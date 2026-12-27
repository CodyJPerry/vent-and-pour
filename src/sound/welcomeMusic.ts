import { mixTune } from './instruments';
import { createMusic } from './music';
import { onWake, soundSetting, speaker } from './sounds';

/** Plays on the welcome screen. It shares the workbench's sound switch. */
export const welcomeMusic = createMusic({ speaker, mix: mixTune, isAllowed: soundSetting.isOn });
onWake(welcomeMusic.play);
soundSetting.subscribe(() => {
  if (!soundSetting.isOn()) welcomeMusic.silence();
});
