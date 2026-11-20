import React from "react";
import { Composition } from "remotion";
import { CervezasTest, TEST_FRAMES } from "./test/Short";
export const Root: React.FC = () => <Composition id="CervezasTest" component={CervezasTest} durationInFrames={TEST_FRAMES} fps={30} width={1080} height={1920} />;
