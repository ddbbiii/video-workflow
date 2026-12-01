import { Pen, blobPts, headBlob, thickAngle } from "../bridge/toon";

type Point = [number, number];

export function drawHeadModel(p: Pen, isDouble: boolean) {
  const skin = isDouble ? "#c8c2ae" : "#dcb39c";
  const skinShadow = isDouble ? "#71636a" : "#9d736b";
  const shadow = isDouble ? "#62545e" : "#997269";
  const light = -2.1;
  const head = {
    ...headBlob(56, isDouble ? 91 : 94),
    b: isDouble ? 142 : 121,
    nTop: 2.1,
    nBot: isDouble ? 1.55 : 2.2,
    egg: isDouble ? -0.32 : -0.15,
    asym: isDouble ? 0.072 : 0.025,
    rot: 0,
  };
  const cy = isDouble ? 184 : 170;
  const outline = blobPts(195, cy, head);

  p.poly([[157, 265], [236, 265], [245, 337], [196, 365], [148, 337]], skinShadow, 4);
  p.ell(103, 166, 16, 23, skinShadow, 4, 0, 360, -18);
  p.ell(285, 164, 16, 23, skinShadow, 4, 0, 360, 16);
  p.shadedFill(outline, skin, skinShadow, light, 125, 0.6, 0.58, 1.44);
  p.clip(outline, () => {
    p.poly([[97, 169], [143, 194], [126, 217], [153, 250], [167, 297], [107, 263]], shadow, 0);
    p.poly([[292, 167], [240, 198], [257, 222], [231, 250], [216, 308], [292, 276]], shadow, 0);
    p.stroke([[117, 210], [134, 195], [150, 197]], 2, skin);
    p.stroke([[245, 198], [258, 194], [270, 201]], 2, skin);
  });
  p.inkRing(outline, 4, thickAngle(light));

  const hair: Point[] = [
    [107, 150], [95, 119], [96, 88], [106, 65], [130, 46], [162, 34], [195, 31], [214, 38],
    [238, 41], [263, 55], [282, 74], [290, 102], [284, 135], [275, 150], [264, 104], [254, 92],
    [232, 101], [207, 97], [178, 80], [166, 98], [144, 113], [118, 120],
  ];
  p.shadedFill(hair, "#3b3439", "#211d27", light, 106, 0.55, 0.6, 1.3);
  p.poly(hair, null, 4);
  p.stroke([[108, 107], [120, 78], [151, 55], [178, 48], [159, 71], [131, 93]], 3, "#62545a");
  p.stroke([[214, 52], [237, 57], [259, 72], [274, 94]], 2.7, "#62545a");

  for (const side of [-1, 1]) {
    const x = 195 + side * 40;
    const y = 150 + (isDouble ? side * 8 : side);
    const open = isDouble ? (side < 0 ? 10 : 5) : 7;
    p.ell(x, y + 2, 25, isDouble ? 18 : 13, isDouble ? "#584850" : "#b38d7d", 0, 0, 360, 8 * side);
    p.stroke([[x - 21, y - 16], [x - 9, y - 21], [x + 7, y - 22], [x + 19, y - 18]], isDouble ? 3.5 : 4.6);
    p.poly([
      [x - 19, y], [x - 10, y - open * 0.76], [x + 4, y - open], [x + 13, y - open * 0.45],
      [x + 20, y + 1], [x + 9, y + open * 0.65], [x - 6, y + open * 0.7],
    ], isDouble ? "#c5c7b3" : "#efe3cc", 2);
    p.ell(x + (isDouble ? 1 : 4), y, isDouble ? 2.8 : 5.1, isDouble ? 3.7 : 5.4, "#28232a", 0);
    if (!isDouble) p.dot(x + 6, y - 2, 1.4, "#f5ead5");
    p.stroke([[x - 17, y + 14], [x - 5, y + 19], [x + 11, y + 15]], 2, "#6f5960");
  }

  p.poly([[193, 156], [179, 200], [188, 209], [205, 202], [197, 194]], shadow, 0);
  p.stroke([[178, 201], [184, 199], [189, 203]], 2.5, "#59444a");
  p.stroke([[196, 203], [201, 199], [207, 200]], 2.5, "#59444a");
  if (isDouble) {
    p.poly([[147, 236], [173, 241], [206, 239], [233, 226], [241, 214], [236, 238], [221, 254], [193, 262], [167, 255]], "#563e47", 0);
    p.poly([[149, 238], [178, 245], [209, 240], [239, 219], [226, 243], [204, 253], [180, 253], [163, 247]], "#29202a", 2);
    p.poly([[157, 241], [182, 247], [209, 242], [233, 224], [220, 241], [202, 247], [178, 249]], "#c9c3ae", 0);
    p.stroke([[241, 217], [246, 206], [245, 201]], 2.5, "#59444a");
    p.stroke([[172, 282], [194, 292], [217, 280]], 2.5, "#635056");
  } else {
    p.poly([[164, 233], [181, 227], [195, 229], [210, 226], [225, 233], [207, 242], [187, 243]], "#a17672", 0);
    p.stroke([[164, 233], [180, 234], [199, 232], [225, 233]], 2.4, "#5b4249");
    p.stroke([[180, 263], [195, 267], [211, 262]], 2, "#906760");
  }
}
