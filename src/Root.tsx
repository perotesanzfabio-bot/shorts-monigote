import React from "react";
import { Composition } from "remotion";
import { CervezasTest, TEST_FRAMES } from "./test/Short";
import { Despertar, DESPERTAR_FRAMES } from "./despertar/Short";
import { Metabolismo, METABOLISMO_FRAMES } from "./metabolismo/Short";
import { Stanford, STANFORD_FRAMES } from "./stanford/Short";
export const Root: React.FC = () => (
  <>
    <Composition id="CervezasTest" component={CervezasTest} durationInFrames={TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Despertar3" component={Despertar} durationInFrames={DESPERTAR_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Metabolismo30" component={Metabolismo} durationInFrames={METABOLISMO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Stanford71" component={Stanford} durationInFrames={STANFORD_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
