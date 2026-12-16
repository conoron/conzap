// Bidirectional poetic thesaurus clusters:
// Each entry pairs direct synonyms with evocative/sensory vocabulary for poetry.
export interface ThesaurusCluster {
  synonyms: string[];
  evocative: string[];
}

export const POETIC_THESAURUS_CLUSTERS: ThesaurusCluster[] = [
  {
    synonyms: ['light', 'glow', 'radiance', 'luminance', 'luster', 'gleam', 'brightness'],
    evocative: ['halo', 'beacon', 'phosphor', 'incandescence', 'auroral', 'sunbeam', 'glint', 'shimmer'],
  },
  {
    synonyms: ['dark', 'darkness', 'gloom', 'murk', 'obscurity', 'blackness', 'dimness'],
    evocative: ['obsidian', 'velvet', 'nocturne', 'eclipse', 'abyss', 'midnight', 'pitch', 'ebony'],
  },
  {
    synonyms: ['shadow', 'shade', 'silhouette', 'penumbra', 'umbra', 'profile', 'outline'],
    evocative: ['ghost', 'afterimage', 'dusk', 'veil', 'phantom', 'wraith', 'echo', 'hollow'],
  },
  {
    synonyms: ['night', 'nighttime', 'evening', 'darkfall', 'eventide', 'nocturne'],
    evocative: ['vesper', 'twilight', 'starlight', 'moonfall', 'midnight', 'witching', 'slumber'],
  },
  {
    synonyms: ['twilight', 'dusk', 'sundown', 'sunset', 'gloaming', 'half-light', 'crepuscule'],
    evocative: ['ember', 'afterglow', 'indigo', 'violet', 'horizon', 'fade', 'amber'],
  },
  {
    synonyms: ['dawn', 'daybreak', 'sunrise', 'morning', 'aurora', 'first-light', 'cockcrow'],
    evocative: ['dewfall', 'rosy', 'matins', 'eastward', 'awakening', 'gold-leaf', 'mist'],
  },
  {
    synonyms: ['moon', 'lunar', 'crescent', 'orb', 'satellite', 'selene'],
    evocative: ['silver', 'tide-puller', 'ivory', 'pale', 'waxing', 'waning', 'lantern'],
  },
  {
    synonyms: ['star', 'stars', 'constellation', 'asterism', 'celestial', 'nova'],
    evocative: ['pinprick', 'spark', 'firmament', 'galaxy', 'cosmos', 'ember', 'polar'],
  },
  {
    synonyms: ['sky', 'heavens', 'firmament', 'vault', 'canopy', 'atmosphere', 'ether'],
    evocative: ['azure', 'cerulean', 'zenith', 'expanse', 'horizon', 'celadon', 'blue'],
  },
  {
    synonyms: ['cloud', 'clouds', 'vapor', 'nebula', 'overcast', 'billow', 'nimbus'],
    evocative: ['cirrus', 'wool', 'shroud', 'drift', 'thunderhead', 'veil', 'tuft'],
  },
  {
    synonyms: ['rain', 'rainfall', 'drizzle', 'downpour', 'shower', 'deluge', 'sprinkle'],
    evocative: ['petrichor', 'silver-thread', 'monsoon', 'patter', 'teardrop', 'squall', 'mist'],
  },
  {
    synonyms: ['mist', 'fog', 'haze', 'vapor', 'steam', 'haar', 'smog'],
    evocative: ['gossamer', 'gauze', 'shroud', 'spectral', 'breath', 'curl', 'opaque'],
  },
  {
    synonyms: ['frost', 'ice', 'rime', 'freeze', 'glaze', 'hoarfrost', 'chill'],
    evocative: ['crystalline', 'brittle', 'glass', 'splinter', 'silvered', 'winter', 'lacquer'],
  },
  {
    synonyms: ['snow', 'snowfall', 'flurry', 'drift', 'blizzard', 'sleet', 'powder'],
    evocative: ['alabaster', 'hush', 'blanket', 'flake', 'ermine', 'swan-down', 'chalk'],
  },
  {
    synonyms: ['wind', 'breeze', 'gale', 'gust', 'zephyr', 'draft', 'tempest'],
    evocative: ['trade-wind', 'whirl', 'sigh', 'current', 'mistral', 'howl', 'flutter'],
  },
  {
    synonyms: ['storm', 'tempest', 'squall', 'hurricane', 'gale', 'thunderstorm'],
    evocative: ['fury', 'lightning', 'upheaval', 'maelstrom', 'crack', 'turbulence', 'surge'],
  },
  {
    synonyms: ['water', 'liquid', 'current', 'stream', 'flow', 'brine', 'aqua'],
    evocative: ['ripple', 'mirror', 'mercury', 'silk', 'clear', 'pool', 'eddy'],
  },
  {
    synonyms: ['ocean', 'sea', 'deep', 'main', 'brine', 'expanse', 'waters'],
    evocative: ['pelagic', 'salt', 'fathom', 'horizon', 'undertow', 'leviathan', 'surge'],
  },
  {
    synonyms: ['tide', 'tides', 'swell', 'current', 'ebb', 'flood', 'surf'],
    evocative: ['undertow', 'crest', 'foam', 'wash', 'moon-pulled', 'shoreward', 'break'],
  },
  {
    synonyms: ['wave', 'waves', 'billow', 'crest', 'breaker', 'roller', 'ripple'],
    evocative: ['curl', 'whitecap', 'foam', 'spume', 'cascade', 'undulation', 'froth'],
  },
  {
    synonyms: ['river', 'stream', 'brook', 'creek', 'rivulet', 'tributary', 'watercourse'],
    evocative: ['meander', 'bend', 'shoal', 'current', 'ribbon', 'torrent', 'ford'],
  },
  {
    synonyms: ['shore', 'coast', 'beach', 'shoreline', 'strand', 'bank', 'seaboard'],
    evocative: ['shingle', 'dune', 'littoral', 'tideline', 'driftwood', 'cove', 'sandbar'],
  },
  {
    synonyms: ['sand', 'grit', 'grain', 'silt', 'dune', 'shingle'],
    evocative: ['hourglass', 'gold-dust', 'shore', 'footprint', 'shifting', 'bleached'],
  },
  {
    synonyms: ['earth', 'soil', 'ground', 'dirt', 'loam', 'clay', 'terra'],
    evocative: ['humus', 'moss', 'bedrock', 'turf', 'root-bed', 'ochre', 'sod'],
  },
  {
    synonyms: ['stone', 'rock', 'boulder', 'pebble', 'slate', 'granite', 'flint'],
    evocative: ['monolith', 'fossil', 'cairn', 'marble', 'basalt', 'crag', 'shard'],
  },
  {
    synonyms: ['mountain', 'peak', 'summit', 'ridge', 'crest', 'alp', 'crag'],
    evocative: ['promontory', 'spire', 'ridge-line', 'cliff', 'highland', 'scarp', 'slope'],
  },
  {
    synonyms: ['forest', 'woods', 'woodland', 'grove', 'timberland', 'thicket', 'copse'],
    evocative: ['canopy', 'understory', 'bough', 'glade', 'fern', 'pine', 'cathedral'],
  },
  {
    synonyms: ['tree', 'trees', 'timber', 'sapling', 'oak', 'pine', 'willow'],
    evocative: ['bough', 'crown', 'bark', 'canopy', 'heartwood', 'root', 'limb'],
  },
  {
    synonyms: ['branch', 'bough', 'limb', 'twig', 'sprig', 'shoot', 'tendril'],
    evocative: ['fork', 'reach', 'foliage', 'lattice', 'arbor', 'knot', 'leaf-tip'],
  },
  {
    synonyms: ['leaf', 'leaves', 'foliage', 'frond', 'blade', 'petal', 'needle'],
    evocative: ['canopy', 'rustle', 'vein', 'autumn', 'emerald', 'flutter', 'litter'],
  },
  {
    synonyms: ['grass', 'meadow', 'pasture', 'turf', 'sward', 'lawn', 'prairie'],
    evocative: ['blade', 'reed', 'stalk', 'clover', 'field', 'sway', 'hay'],
  },
  {
    synonyms: ['flower', 'blossom', 'bloom', 'floret', 'bud', 'petal'],
    evocative: ['corolla', 'nectar', 'pollen', 'thorn', 'garland', 'stem', 'unfurl'],
  },
  {
    synonyms: ['fire', 'flame', 'blaze', 'inferno', 'combustion', 'conflagration'],
    evocative: ['ember', 'spark', 'cinder', 'hearth', 'pyre', 'ash', 'flicker'],
  },
  {
    synonyms: ['ember', 'coal', 'spark', 'cinder', 'ash', 'glow'],
    evocative: ['smolder', 'hearth', 'pulse', 'crimson', 'warmth', 'afterburn', 'soot'],
  },
  {
    synonyms: ['quiet', 'still', 'hushed', 'mute', 'tranquil', 'peaceful', 'calm'],
    evocative: ['breathless', 'halcyon', 'serene', 'untroubled', 'whispered', 'paused'],
  },
  {
    synonyms: ['silence', 'stillness', 'hush', 'quietude', 'calm', 'mute', 'lull'],
    evocative: ['pause', 'vacuum', 'reverence', 'repose', 'peace', 'unspoken', 'void'],
  },
  {
    synonyms: ['sound', 'noise', 'tone', 'resonance', 'note', 'cadence', 'timbre'],
    evocative: ['reverberation', 'chord', 'echo', 'hum', 'overtone', 'pulse', 'chime'],
  },
  {
    synonyms: ['voice', 'speech', 'tone', 'utterance', 'timbre', 'chorus', 'tongue'],
    evocative: ['murmur', 'cadence', 'lilt', 'throat', 'breath', 'diction', 'song'],
  },
  {
    synonyms: ['whisper', 'murmur', 'sigh', 'hiss', 'susurrus', 'breath', 'mutter'],
    evocative: ['rustle', 'confession', 'breeze', 'undertone', 'secret', 'hush'],
  },
  {
    synonyms: ['song', 'melody', 'tune', 'ballad', 'chant', 'hymn', 'lyric'],
    evocative: ['refrain', 'canticle', 'aria', 'lullaby', 'evensong', 'verse', 'stanza'],
  },
  {
    synonyms: ['echo', 'reverberation', 'resonance', 'aftersound', 'repetition'],
    evocative: ['memory', 'ghost-note', 'canyon', 'hollow', 'ricochet', 'ripple'],
  },
  {
    synonyms: ['love', 'affection', 'devotion', 'tenderness', 'passion', 'ardor', 'adoration'],
    evocative: ['yearning', 'embrace', 'anchor', 'warmth', 'fealty', 'flame', 'grace'],
  },
  {
    synonyms: ['heart', 'soul', 'spirit', 'core', 'bosom', 'breast', 'center'],
    evocative: ['pulse', 'chamber', 'marrow', 'compass', 'hearth', 'beat', 'vessel'],
  },
  {
    synonyms: ['sorrow', 'grief', 'sadness', 'melancholy', 'woe', 'anguish', 'heartache'],
    evocative: ['elegy', 'lament', 'ache', 'hollow', 'weight', 'salt', 'rue'],
  },
  {
    synonyms: ['joy', 'delight', 'bliss', 'happiness', 'elation', 'rapture', 'gladness'],
    evocative: ['jubilee', 'buoyancy', 'spark', 'lilt', 'sunburst', 'bloom', 'grace'],
  },
  {
    synonyms: ['fear', 'dread', 'terror', 'apprehension', 'alarm', 'fright', 'panic'],
    evocative: ['shiver', 'vertigo', 'tremor', 'shadow', 'chill', 'omen', 'pulse'],
  },
  {
    synonyms: ['hope', 'aspiration', 'faith', 'promise', 'expectation', 'trust', 'optimism'],
    evocative: ['horizon', 'lantern', 'seed', 'sunrise', 'buoy', 'ember', 'wish'],
  },
  {
    synonyms: ['dream', 'vision', 'reverie', 'daydream', 'fantasy', 'illusion', 'mirage'],
    evocative: ['slumber', 'chimera', 'phantasm', 'drift', 'ether', 'wish', 'apparition'],
  },
  {
    synonyms: ['memory', 'recollection', 'remembrance', 'nostalgia', 'recall', 'retrospect'],
    evocative: ['keepsake', 'echo', 'relic', 'amber', 'palimpsest', 'ghost', 'trace'],
  },
  {
    synonyms: ['time', 'era', 'epoch', 'hour', 'duration', 'span', 'eternity'],
    evocative: ['pendulum', 'sandglass', 'season', 'tide', 'chronicle', 'cadence', 'drift'],
  },
  {
    synonyms: ['wait', 'linger', 'tarry', 'bide', 'pause', 'remain', 'stay'],
    evocative: ['vigil', 'watch', 'hover', 'poise', 'standstill', 'hesitate', 'abide'],
  },
  {
    synonyms: ['walk', 'wander', 'stroll', 'roam', 'stride', 'drift', 'amble'],
    evocative: ['pilgrimage', 'saunter', 'meander', 'pace', 'ramble', 'tread', 'roaming'],
  },
  {
    synonyms: ['run', 'race', 'sprint', 'dash', 'rush', 'hurry', 'flee'],
    evocative: ['surge', 'streak', 'dart', 'torrent', 'flight', 'gallop', 'sweep'],
  },
  {
    synonyms: ['fly', 'soar', 'glide', 'hover', 'ascend', 'flutter', 'skim'],
    evocative: ['wing', 'thermal', 'draft', 'loft', 'arc', 'swoop', 'climb'],
  },
  {
    synonyms: ['fall', 'drop', 'descend', 'plunge', 'tumble', 'sink', 'cascade'],
    evocative: ['plummet', 'spill', 'drift', 'collapse', 'rain', 'thaw', 'slip'],
  },
  {
    synonyms: ['break', 'shatter', 'fracture', 'crack', 'splinter', 'cleave', 'split'],
    evocative: ['rupture', 'breach', 'fragment', 'snap', 'sever', 'rift', 'shard'],
  },
  {
    synonyms: ['hold', 'clasp', 'grasp', 'embrace', 'cradle', 'keep', 'clutch'],
    evocative: ['shelter', 'harbor', 'tether', 'anchor', 'fold', 'gather', 'retain'],
  },
  {
    synonyms: ['leave', 'depart', 'vanish', 'fade', 'retreat', 'abandon', 'forsake'],
    evocative: ['drift', 'dissolve', 'recede', 'slip', 'evaporate', 'part', 'ebbing'],
  },
  {
    synonyms: ['shine', 'gleam', 'glisten', 'glitter', 'sparkle', 'shimmer', 'glimmer'],
    evocative: ['iridescent', 'burnish', 'luminous', 'phosphorescent', 'twinkle', 'flash'],
  },
  {
    synonyms: ['silver', 'argent', 'mercury', 'pewter', 'platinum', 'lunar'],
    evocative: ['moonlit', 'quicksilver', 'frost', 'nickel', 'chrome', 'pale', 'sheen'],
  },
  {
    synonyms: ['gold', 'golden', 'amber', 'gilt', 'aureole', 'ochre', 'honey'],
    evocative: ['burnished', 'saffron', 'marigold', 'sunlit', 'brass', 'citrine', 'harvest'],
  },
  {
    synonyms: ['blue', 'azure', 'cerulean', 'cobalt', 'indigo', 'sapphire', 'slate'],
    evocative: ['ultramarine', 'periwinkle', 'oceanic', 'cyan', 'denim', 'twilight', 'teal'],
  },
  {
    synonyms: ['red', 'crimson', 'scarlet', 'ruby', 'vermilion', 'garnet', 'carmine'],
    evocative: ['rust', 'rose', 'blood', 'poppy', 'ember', 'terracotta', 'blush'],
  },
  {
    synonyms: ['green', 'emerald', 'jade', 'verdant', 'moss', 'sage', 'olive'],
    evocative: ['viridian', 'chartreuse', 'pine', 'fern', 'meadow', 'celadon', 'forest'],
  },
  {
    synonyms: ['white', 'ivory', 'alabaster', 'pearl', 'chalk', 'milk', 'pale'],
    evocative: ['linen', 'porcelain', 'bone', 'foam', 'salt', 'swan', 'bleached'],
  },
  {
    synonyms: ['black', 'ebony', 'obsidian', 'onyx', 'jet', 'raven', 'pitch'],
    evocative: ['charcoal', 'soot', 'ink', 'coal', 'midnight', 'slate', 'umber'],
  },
  {
    synonyms: ['cold', 'chilly', 'frigid', 'icy', 'wintry', 'bleak', 'frosty'],
    evocative: ['brisk', 'crystalline', 'sharp', 'bitter', 'glacial', 'numb', 'keen'],
  },
  {
    synonyms: ['warm', 'balmy', 'toasty', 'mild', 'genial', 'tepid', 'cozy'],
    evocative: ['sun-baked', 'amber', 'hearth', 'tender', 'languid', 'golden', 'soft'],
  },
  {
    synonyms: ['soft', 'gentle', 'tender', 'velvet', 'silken', 'delicate', 'mild'],
    evocative: ['feathered', 'muffled', 'whispered', 'lambent', 'pliable', 'downy'],
  },
  {
    synonyms: ['harsh', 'sharp', 'bitter', 'keen', 'severe', 'brittle', 'austere'],
    evocative: ['jagged', 'flint', 'stark', 'incisive', 'raw', 'unforgiving', 'edge'],
  },
  {
    synonyms: ['old', 'ancient', 'aged', 'antique', 'weathered', 'timeless', 'archaic'],
    evocative: ['primordial', 'moss-grown', 'relic', 'patina', 'worn', 'elder', 'faded'],
  },
  {
    synonyms: ['young', 'new', 'fresh', 'nascent', 'budding', 'youthful', 'fledgling'],
    evocative: ['green', 'tender', 'unwritten', 'morning', 'dew-fresh', 'supple', 'spring'],
  },
  {
    synonyms: ['lonely', 'solitary', 'alone', 'isolated', 'forsaken', 'lone', 'unaccompanied'],
    evocative: ['hermit', 'astray', 'adrift', 'single', 'stark', 'exile', 'unanswered'],
  },
  {
    synonyms: ['empty', 'hollow', 'void', 'vacant', 'bare', 'barren', 'desolate'],
    evocative: ['echoing', 'uninhabited', 'husk', 'shell', 'open', 'stripped', 'blank'],
  },
  {
    synonyms: ['bird', 'crow', 'raven', 'sparrow', 'swallow', 'heron', 'lark'],
    evocative: ['wing', 'feather', 'beak', 'plumage', 'flight', 'flock', 'perch'],
  },
  {
    synonyms: ['home', 'hearth', 'haven', 'shelter', 'sanctuary', 'harbor', 'abode'],
    evocative: ['threshold', 'eaves', 'lantern', 'anchor', 'roof', 'nest', 'refuge'],
  },
  {
    synonyms: ['road', 'path', 'trail', 'lane', 'way', 'track', 'passage'],
    evocative: ['byway', 'cobble', 'crossroads', 'turn', 'horizon', 'footpath', 'route'],
  },
  {
    synonyms: ['door', 'gate', 'portal', 'threshold', 'entry', 'archway', 'hinge'],
    evocative: ['latch', 'keyhole', 'lintel', 'passage', 'sill', 'open', 'frame'],
  },
  {
    synonyms: ['window', 'pane', 'casement', 'sill', 'lattice', 'glass', 'aperture'],
    evocative: ['frame', 'glimpse', 'frost', 'curtain', 'outlook', 'reflection', 'ledge'],
  },
  {
    synonyms: ['sleep', 'slumber', 'rest', 'repose', 'doze', 'nap', 'hibernation'],
    evocative: ['dream', 'pillow', 'lull', 'stillness', 'nightfall', 'drift', 'hush'],
  },
  {
    synonyms: ['breath', 'inhale', 'exhale', 'sigh', 'respiration', 'pant', 'gasp'],
    evocative: ['vapor', 'wind', 'pulse', 'rib', 'chest', 'air', 'whisper'],
  },
  {
    synonyms: ['blood', 'pulse', 'vein', 'artery', 'lifeblood', 'crimson', 'marrow'],
    evocative: ['heartbeat', 'rhythm', 'warmth', 'tide', 'thread', 'vital', 'thrum'],
  },
  {
    synonyms: ['hand', 'palm', 'fingers', 'knuckle', 'wrist', 'fist', 'grip'],
    evocative: ['touch', 'reach', 'callus', 'crease', 'cradle', 'gesture', 'trace'],
  },
  {
    synonyms: ['eye', 'eyes', 'gaze', 'glance', 'sight', 'vision', 'iris'],
    evocative: ['pupil', 'horizon', 'mirror', 'watch', 'blink', 'glimpse', 'stare'],
  },
  {
    synonyms: ['broken', 'shattered', 'fractured', 'cracked', 'splintered', 'ruined', 'torn'],
    evocative: ['frayed', 'chipped', 'weathered', 'scattered', 'unmended', 'hollow'],
  },
  {
    synonyms: ['gentle', 'soft', 'tender', 'kind', 'mild', 'benign', 'soothing'],
    evocative: ['featherlight', 'halcyon', 'unhurried', 'lambent', 'velvet', 'calm'],
  },
  {
    synonyms: ['beauty', 'grace', 'elegance', 'splendor', 'loveliness', 'charm', 'poise'],
    evocative: ['symmetry', 'bloom', 'luster', 'harmony', 'allure', 'radiance', 'craft'],
  },
  {
    synonyms: ['truth', 'verity', 'candor', 'honesty', 'fact', 'clarity', 'reality'],
    evocative: ['marrow', 'bedrock', 'unvarnished', 'glass', 'grain', 'lantern', 'proof'],
  },
  {
    synonyms: ['promise', 'vow', 'oath', 'pledge', 'word', 'covenant', 'troth'],
    evocative: ['tether', 'knot', 'seal', 'anchor', 'bond', 'spoken', 'trust'],
  },
  {
    synonyms: ['change', 'shift', 'alter', 'transform', 'turn', 'drift', 'evolve'],
    evocative: ['metamorphosis', 'molt', 'tide', 'season', 'transmute', 'unfold', 'ebb'],
  },
  {
    synonyms: ['grow', 'bloom', 'flourish', 'thrive', 'sprout', 'wax', 'ripen'],
    evocative: ['unfurl', 'climb', 'root', 'swell', 'stretch', 'burgeon', 'reach'],
  },
  {
    synonyms: ['fade', 'wane', 'dim', 'wither', 'dissolve', 'pale', 'ebb'],
    evocative: ['recede', 'bleach', 'thin', 'evaporate', 'dusk', 'ghost', 'fray'],
  },
  {
    synonyms: ['secret', 'mystery', 'riddle', 'enigma', 'cipher', 'arcane', 'hidden'],
    evocative: ['veiled', 'unspoken', 'locked', 'whispered', 'buried', 'code', 'undercurrent'],
  },
  {
    synonyms: ['far', 'distant', 'remote', 'yonder', 'afar', 'removed', 'beyond'],
    evocative: ['horizon', 'faint', 'blue-washed', 'unreachable', 'outer', 'past'],
  },
  {
    synonyms: ['near', 'close', 'adjacent', 'beside', 'nigh', 'intimate', 'next'],
    evocative: ['hand-reach', 'whisper-close', 'shoulder', 'tethered', 'warm', 'here'],
  },
  {
    synonyms: ['remember', 'recall', 'recollect', 'reminisce', 'retain', 'preserve'],
    evocative: ['echo', 'press', 'keep', 'trace', 'etch', 'unearth', 'summon'],
  },
  {
    synonyms: ['forget', 'overlook', 'omit', 'efface', 'erase', 'unlearn'],
    evocative: ['mist', 'fade', 'wash', 'let-go', 'drift', 'blur', 'slip'],
  },
  {
    synonyms: ['listen', 'hear', 'heed', 'attend', 'hark', 'eavesdrop'],
    evocative: ['lean', 'catch', 'echo', 'cup', 'tune', 'wait', 'absorb'],
  },
  {
    synonyms: ['see', 'behold', 'watch', 'gaze', 'observe', 'witness', 'glimpse'],
    evocative: ['trace', 'discern', 'drink-in', 'notice', 'frame', 'study', 'read'],
  },
  {
    synonyms: ['write', 'compose', 'inscribe', 'pen', 'draft', 'etch', 'scribe'],
    evocative: ['ink', 'carve', 'stitch', 'record', 'trace', 'verse', 'spin'],
  },
  {
    synonyms: ['poem', 'verse', 'lyric', 'sonnet', 'ballad', 'elegy', 'ode'],
    evocative: ['stanza', 'cadence', 'meter', 'couplet', 'haiku', 'canticle', 'song'],
  },
  {
    synonyms: ['wild', 'untamed', 'feral', 'fierce', 'unruly', 'free', 'unbridled'],
    evocative: ['thorn', 'brier', 'windblown', 'raw', 'ramble', 'untethered', 'storm'],
  },
  {
    synonyms: ['sweet', 'honeyed', 'nectared', 'sugared', 'melodic', 'pleasant', 'fragrant'],
    evocative: ['clove', 'orchard', 'ripe', 'clover', 'amber', 'balm', 'luscious'],
  },
  {
    synonyms: ['bitter', 'acrid', 'tart', 'sour', 'astringent', 'sharp', 'biting'],
    evocative: ['brine', 'wormwood', 'ash', 'rind', 'frost', 'gall', 'tang'],
  },
];
