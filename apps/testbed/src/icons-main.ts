/** Installed-package facade and advanced-provider acceptance, including subpath assets. */
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAur } from '@alxarafe/aur';
import { provideThemeRuntime } from '@alxarafe/ui-runtime';
import {
    IconTestbed,
    InvalidIconTestbed,
    ICON_DEFAULT,
    ICON_THEMES,
    SvgIcon,
    CssIcon,
} from './icons';
const query = new URLSearchParams(location.search);
bootstrapApplication(query.has('invalid') ? InvalidIconTestbed : IconTestbed, {
    providers: query.has('advanced')
        ? provideThemeRuntime([ICON_DEFAULT, ...ICON_THEMES])
        : [
              provideAur({
                  themes: ICON_THEMES,
                  icons: {
                      ...ICON_DEFAULT.icons,
                      ...(query.has('override') ? { save: SvgIcon } : {}),
                      ...(query.has('fail-default') ? { save: CssIcon } : {}),
                  },
              }),
          ],
})
    .then((app) => Object.assign(window, { iconQA: app.components[0]!.instance }))
    .catch((error) => {
        console.error(error);
        throw error;
    });
