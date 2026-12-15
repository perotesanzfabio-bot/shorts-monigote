import React from "react";
import { Composition } from "remotion";
import { CervezasTest, TEST_FRAMES } from "./test/Short";
import { Despertar, DESPERTAR_FRAMES } from "./despertar/Short";
import { Metabolismo, METABOLISMO_FRAMES } from "./metabolismo/Short";
import { Universo25, UNIVERSO_FRAMES } from "./universo25/Short";
import { MitoTest, MITO_FRAMES } from "./mito/Short";
import { Franklin, FRANKLIN_FRAMES } from "./franklin/Short";
import { Franklin2, FRANKLIN2_FRAMES } from "./franklin2/Short";
import { Zeigarnik, ZEIGARNIK_FRAMES } from "./zeigarnik/Short";
import { Interes, INTERES_FRAMES } from "./interes/Short";
import { Leer, LEER_FRAMES } from "./leer/Short";
import { Rasgos, RASGOS_FRAMES } from "./rasgos/Short";
import { Vibras, VIBRAS_FRAMES } from "./vibras/Short";
import { Edad25, EDAD25_FRAMES } from "./edad25/Short";
import { Copia, COPIA_FRAMES } from "./copia/Short";
import { Ensueno, ENSUENO_FRAMES } from "./ensueno/Short";
import { UltimoMinuto, ULTIMO_FRAMES } from "./ultimominuto/Short";
import { Suenos, SUENOS_FRAMES } from "./suenos/Short";
import { Infj, INFJ_FRAMES } from "./infj/Short";
import { Amistad6, AMISTAD6_FRAMES } from "./amistad6/Short";
import { Mentiras, MENTIRAS_FRAMES } from "./mentiras/Short";
import { Refuerzo, REFUERZO_FRAMES } from "./refuerzo/Short";
import { B3Talento, B3TALENTO_FRAMES } from "./b3talento/Short";
import { Foco, FOCO_FRAMES } from "./foco/Short";
import { Critica, CRITICA_FRAMES } from "./critica/Short";
import { Noche, NOCHE_FRAMES } from "./noche/Short";
import { Atencion, ATENCION_FRAMES } from "./atencion/Short";
import { DespertarMovil, DMOVIL_FRAMES } from "./despertarmovil/Short";
import { TalentoOscuro, TALENTO_OSCURO_FRAMES } from "./talentooscuro/Short";
import { AtencionOscuro, ATENCION_OSCURO_FRAMES } from "./atencionoscuro/Short";
import { FocoOscuro, FOCO_OSCURO_FRAMES } from "./focooscuro/Short";
import { NocheOscuro, NOCHE_OSCURO_FRAMES } from "./nocheoscuro/Short";
export const Root: React.FC = () => (
  <>
    <Composition id="CervezasTest" component={CervezasTest} durationInFrames={TEST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Despertar3" component={Despertar} durationInFrames={DESPERTAR_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Metabolismo30" component={Metabolismo} durationInFrames={METABOLISMO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Universo25" component={Universo25} durationInFrames={UNIVERSO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="B3Talento" component={B3Talento} durationInFrames={B3TALENTO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Foco" component={Foco} durationInFrames={FOCO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Critica" component={Critica} durationInFrames={CRITICA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Noche" component={Noche} durationInFrames={NOCHE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Atencion" component={Atencion} durationInFrames={ATENCION_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DespertarMovil" component={DespertarMovil} durationInFrames={DMOVIL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TalentoOscuro" component={TalentoOscuro} durationInFrames={TALENTO_OSCURO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="AtencionOscuro" component={AtencionOscuro} durationInFrames={ATENCION_OSCURO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="FocoOscuro" component={FocoOscuro} durationInFrames={FOCO_OSCURO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="NocheOscuro" component={NocheOscuro} durationInFrames={NOCHE_OSCURO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Refuerzo" component={Refuerzo} durationInFrames={REFUERZO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Mentiras" component={Mentiras} durationInFrames={MENTIRAS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Amistad6" component={Amistad6} durationInFrames={AMISTAD6_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Infj" component={Infj} durationInFrames={INFJ_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Suenos" component={Suenos} durationInFrames={SUENOS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="UltimoMinuto" component={UltimoMinuto} durationInFrames={ULTIMO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Ensueno" component={Ensueno} durationInFrames={ENSUENO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Copia" component={Copia} durationInFrames={COPIA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Edad25" component={Edad25} durationInFrames={EDAD25_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Vibras" component={Vibras} durationInFrames={VIBRAS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Rasgos" component={Rasgos} durationInFrames={RASGOS_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Leer" component={Leer} durationInFrames={LEER_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Interes" component={Interes} durationInFrames={INTERES_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Zeigarnik" component={Zeigarnik} durationInFrames={ZEIGARNIK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Franklin2" component={Franklin2} durationInFrames={FRANKLIN2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Franklin" component={Franklin} durationInFrames={FRANKLIN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MitoTest" component={MitoTest} durationInFrames={MITO_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
