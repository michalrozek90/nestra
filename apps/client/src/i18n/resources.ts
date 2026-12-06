import { enAuth } from './en/auth';
import { enCommon } from './en/common';
import { enNotes } from './en/notes';
import { enReleases } from './en/releases';
import { enSettings } from './en/settings';
import { enShopping } from './en/shopping';
import { enShoppingHome } from './en/shopping-home';
import { enShoppingLibrary } from './en/shopping-library';
import { enShoppingOrder } from './en/shopping-order';
import { enShoppingPreset } from './en/shopping-preset';
import { enShoppingSettings } from './en/shopping-settings';
import { plAuth } from './pl/auth';
import { plCommon } from './pl/common';
import { plNotes } from './pl/notes';
import { plReleases } from './pl/releases';
import { plSettings } from './pl/settings';
import { plShopping } from './pl/shopping';
import { plShoppingHome } from './pl/shopping-home';
import { plShoppingLibrary } from './pl/shopping-library';
import { plShoppingOrder } from './pl/shopping-order';
import { plShoppingPreset } from './pl/shopping-preset';
import { plShoppingSettings } from './pl/shopping-settings';

export const resources = {
  en: {
    auth: enAuth,
    common: enCommon,
    notes: enNotes,
    releases: enReleases,
    settings: enSettings,
    shopping: enShopping,
    shoppingHome: enShoppingHome,
    shoppingLibrary: enShoppingLibrary,
    shoppingOrder: enShoppingOrder,
    shoppingPreset: enShoppingPreset,
    shoppingSettings: enShoppingSettings,
  },
  pl: {
    auth: plAuth,
    common: plCommon,
    notes: plNotes,
    releases: plReleases,
    settings: plSettings,
    shopping: plShopping,
    shoppingHome: plShoppingHome,
    shoppingLibrary: plShoppingLibrary,
    shoppingOrder: plShoppingOrder,
    shoppingPreset: plShoppingPreset,
    shoppingSettings: plShoppingSettings,
  },
} as const;
