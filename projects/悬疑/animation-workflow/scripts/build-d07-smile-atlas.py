"""Bake the Smile action's bitmap mesh into textures for the D07 approach scene."""

import json
from pathlib import Path
from zipfile import ZipFile

import cv2
import numpy as np
from PIL import Image


WORKFLOW = Path(__file__).resolve().parents[1]
RIG = WORKFLOW.parent / 'episodes/20261128-huaerzi/characters/face-asset-pilot/d07-mouth-rig-pilot'
OUTPUT = WORKFLOW / 'assets/huaerzi-approach/d07-smile-atlas.png'
CELL = (320, 120)
ORIGIN = (72, 64)
GRID = 5


def read_rig():
    with ZipFile(RIG / 'D07-Smile.moho') as project:
        document = json.loads(project.read('Project.mohoproj'))
    rig = next(layer for layer in document['layers'] if layer['name'] == 'D07 Smile Rig')
    mouth = next(layer for layer in rig['layers'] if layer['name'] == 'Smile texture')
    warp = next(layer for layer in rig['layers'] if layer['uuid'] == mouth['distortion_layer_uuid'])
    mesh = warp['mesh']
    with Image.open(RIG / mouth['image_path']) as image:
        texture = np.asarray(image.convert('RGBA'), dtype=np.float32) / 255
    half_size = np.array([texture.shape[1], texture.shape[0]]) / 2
    pixels_per_unit = document['project_data']['height'] / 2
    wide, cold = [], []
    for point in mesh['points']:
        action = next(a for a in point['position']['actions'] if a['name'] == 'Smile')
        start, end = action['pose']['val']
        wide.append(half_size + pixels_per_unit * np.array([start['x'], -start['y']]))
        cold.append(half_size + pixels_per_unit * np.array([end['x'], -end['y']]))
    triangles = []
    for shape in mesh['shapes']:
        ids = {p['point'] for edge in shape['edges']['curve'] for p in mesh['curves'][edge]['points']}
        if len(ids) != 3:
            raise ValueError('The Smile warp mesh must be triangulated')
        triangles.append(sorted(ids))
    texture[..., :3] *= texture[..., 3:4]
    return texture, np.array(wide), np.array(cold), triangles


def render_pose(texture, wide, cold, triangles, strength):
    out_width, out_height = CELL
    origin = np.array(ORIGIN)
    points = cold + (wide - cold) * strength - origin
    source_map = np.full((out_height, out_width, 2), -1, dtype=np.float32)
    for ids in triangles:
        target = points[ids]
        lo = np.maximum(np.floor(target.min(axis=0)).astype(int), 0)
        hi = np.minimum(np.ceil(target.max(axis=0)).astype(int) + 1, CELL)
        if np.any(hi <= lo):
            continue
        x, y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1]))
        basis = (target[1:] - target[0]).T
        uv = (np.stack((x, y), axis=-1) + 0.5 - target[0]) @ np.linalg.inv(basis).T
        inside = (uv[..., 0] >= -1e-7) & (uv[..., 1] >= -1e-7) & (uv.sum(axis=-1) <= 1 + 1e-7)
        source = wide[ids]
        sample = source[0] + uv @ (source[1:] - source[0]) - 0.5
        source_map[y[inside], x[inside]] = sample[inside]

    result = cv2.remap(texture, source_map, None, cv2.INTER_LINEAR)
    alpha = result[..., 3:4]
    np.divide(result[..., :3], alpha, out=result[..., :3], where=alpha > 0)
    return Image.fromarray(np.rint(np.clip(result, 0, 1) * 255).astype(np.uint8))


def main():
    texture, wide, cold, triangles = read_rig()
    atlas = Image.new('RGBA', (CELL[0] * GRID, CELL[1] * GRID))
    for index in range(GRID ** 2):
        frame = render_pose(texture, wide, cold, triangles, index / (GRID ** 2 - 1))
        left, top, right, bottom = frame.getbbox()
        if not (0 < left < right < CELL[0] and 0 < top < bottom < CELL[1]):
            raise ValueError(f'Pose {index} reaches the edge of its atlas cell')
        atlas.paste(frame, ((index % GRID) * CELL[0], (index // GRID) * CELL[1]))
    atlas.save(OUTPUT, optimize=True)


if __name__ == '__main__':
    main()
