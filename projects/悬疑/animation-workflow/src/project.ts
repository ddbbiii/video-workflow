import {makeProject} from '@motion-canvas/core';
import guiqiAwakening from './scenes/guiqi-awakening?scene';
import huaerziPilot from './scenes/huaerzi-pilot?scene';
import huaerziKeys from './scenes/huaerzi-keys?scene';
import motionModulesReview from './scenes/motion-modules-review?scene';
import huaerziApproach from './scenes/huaerzi-approach?scene';
import uncannyWorkflow from './scenes/uncanny-workflow?scene';
import bodyWalkReview from './scenes/body-walk-review?scene';
import visitorFullBody from './scenes/visitor-full-body?scene';
import clerkFullBody from './scenes/clerk-full-body?scene';
import counterInteraction from './scenes/counter-interaction?scene';

export default makeProject({
  scenes: [visitorFullBody, clerkFullBody, counterInteraction, bodyWalkReview, guiqiAwakening, huaerziPilot, huaerziApproach, huaerziKeys, motionModulesReview, uncannyWorkflow],
});
