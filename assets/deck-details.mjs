const details = {
  'base-christmas': ['❄', 'Christmas across decades'],
  party: ['♪', 'Familiar party favorites'],
  'base-intl': ['◎', 'Decades of hits'],
  'base-hungary': ['♫', 'Hungarian radio classics'],
  'base-classic-metal': ['ϟ', 'Foundations of metal'],
  'base-heavy-metal': ['ϟ', 'Heavy across decades'],
  'base-punk-nu': ['ϟ', 'Punk meets nu-metal'],
  'base-rap': ['♬', 'Classic rap anthems'],
  'base-hu-00s': ['♫', 'Hungarian noughties hits'],
  'base-hu-10s': ['♫', 'Hungarian tens hits'],
  'base-hu-20s': ['♫', 'Hungarian twenties hits'],
  'base-intl-00s': ['◎', 'Global noughties hits'],
  'base-intl-10s': ['◎', 'Global tens hits'],
  'base-intl-20s': ['◎', 'Global twenties hits'],
  'base-hu-alt': ['♫', 'Hungarian alternative favorites'],
  'base-hu-explicit': ['♫', 'Explicit Hungarian tracks'],
  'base-edm': ['≋', 'Electronic dance anthems'],
  'base-classical-top': ['𝄞', 'Essential classical works'],
  'base-classical-bach': ['𝄞', 'Bach and Baroque'],
  'base-classical-mozart': ['𝄞', 'Mozart and contemporaries'],
  'base-classical-romantic': ['𝄞', 'Piano opera symphonies'],
  'base-classical-modern': ['𝄞', 'Impressionism meets modernism'],
};
export const deckDetails = id => Object.hasOwn(details, id) ? details[id] : ['♪', 'Personal deck collection'];

export const hasDeckCover = id => id !== 'base-christmas' && Object.hasOwn(details, id);
