const STUDY_DECKS = [
  {
    id: 'cell-lab',
    title: 'Cell Lab',
    subtitle: 'Biology basics',
    accent: 0x26c6da,
    cards: [
      { id: 'nucleus', prompt: 'Nucleus', answer: 'Stores DNA and directs the cell' },
      { id: 'mitochondria', prompt: 'Mitochondria', answer: 'Releases energy from food as ATP' },
      { id: 'ribosome', prompt: 'Ribosome', answer: 'Builds proteins from RNA instructions' },
      { id: 'cell-membrane', prompt: 'Cell membrane', answer: 'Controls what enters or leaves' },
      { id: 'golgi', prompt: 'Golgi apparatus', answer: 'Packages and ships proteins' },
      { id: 'chloroplast', prompt: 'Chloroplast', answer: 'Captures light for photosynthesis' },
      { id: 'vacuole', prompt: 'Vacuole', answer: 'Stores water, nutrients, and waste' },
      { id: 'lysosome', prompt: 'Lysosome', answer: 'Breaks down worn-out cell parts' },
      { id: 'diffusion', prompt: 'Diffusion', answer: 'Particles move from high to low concentration' },
      { id: 'osmosis', prompt: 'Osmosis', answer: 'Water moves across a membrane' },
      { id: 'photosynthesis', prompt: 'Photosynthesis', answer: 'Plants make glucose using light' },
      { id: 'cellular-respiration', prompt: 'Cellular respiration', answer: 'Cells turn glucose into usable energy' }
    ]
  },
  {
    id: 'map-sprint',
    title: 'Map Sprint',
    subtitle: 'World geography',
    accent: 0x15b779,
    cards: [
      { id: 'japan', prompt: 'Japan', answer: 'Country whose capital is Tokyo' },
      { id: 'nile', prompt: 'Nile River', answer: 'River that flows north through Egypt' },
      { id: 'andes', prompt: 'Andes', answer: 'Mountain chain along western South America' },
      { id: 'sahara', prompt: 'Sahara', answer: 'Worlds largest hot desert' },
      { id: 'canberra', prompt: 'Canberra', answer: 'Capital city of Australia' },
      { id: 'brazil', prompt: 'Brazil', answer: 'Largest country in South America' },
      { id: 'mediterranean', prompt: 'Mediterranean Sea', answer: 'Sea between Europe and North Africa' },
      { id: 'greenland', prompt: 'Greenland', answer: 'Largest island on Earth' },
      { id: 'himalayas', prompt: 'Himalayas', answer: 'Range containing Mount Everest' },
      { id: 'amazon', prompt: 'Amazon River', answer: 'Major river through northern Brazil' },
      { id: 'kenya', prompt: 'Kenya', answer: 'East African country with capital Nairobi' },
      { id: 'pacific', prompt: 'Pacific Ocean', answer: 'Largest ocean on Earth' }
    ]
  },
  {
    id: 'algebra-boost',
    title: 'Algebra Boost',
    subtitle: 'Core math language',
    accent: 0xffc857,
    cards: [
      { id: 'coefficient', prompt: 'Coefficient', answer: 'Number multiplied by a variable' },
      { id: 'variable', prompt: 'Variable', answer: 'Symbol that stands for an unknown value' },
      { id: 'linear', prompt: 'Linear equation', answer: 'Equation whose graph is a straight line' },
      { id: 'slope', prompt: 'Slope', answer: 'Rate of change between two points' },
      { id: 'intercept', prompt: 'Y-intercept', answer: 'Point where a graph crosses the y-axis' },
      { id: 'distribute', prompt: 'Distributive property', answer: 'Multiply a factor across terms in parentheses' },
      { id: 'combine-like', prompt: 'Combine like terms', answer: 'Add or subtract terms with the same variable part' },
      { id: 'inequality', prompt: 'Inequality', answer: 'Math statement comparing values with signs like > or <' },
      { id: 'solution', prompt: 'Solution', answer: 'Value that makes an equation true' },
      { id: 'exponent', prompt: 'Exponent', answer: 'Tells how many times a base is multiplied' },
      { id: 'ratio', prompt: 'Ratio', answer: 'Comparison of two quantities by division' },
      { id: 'function', prompt: 'Function', answer: 'Rule that assigns one output to each input' }
    ]
  },
  {
    id: 'history-sparks',
    title: 'History Sparks',
    subtitle: 'Civics and eras',
    accent: 0xff7b7b,
    cards: [
      { id: 'magna-carta', prompt: 'Magna Carta', answer: '1215 charter limiting the power of the king' },
      { id: 'renaissance', prompt: 'Renaissance', answer: 'European period of revived art and learning' },
      { id: 'industrial-revolution', prompt: 'Industrial Revolution', answer: 'Shift from hand production to machines' },
      { id: 'constitution', prompt: 'US Constitution', answer: 'Document that sets up the federal government' },
      { id: 'bill-of-rights', prompt: 'Bill of Rights', answer: 'First ten amendments to the Constitution' },
      { id: 'cold-war', prompt: 'Cold War', answer: 'Long rivalry between the United States and Soviet Union' },
      { id: 'suffrage', prompt: 'Suffrage', answer: 'The right to vote' },
      { id: 'abolition', prompt: 'Abolition', answer: 'Movement to end slavery' },
      { id: 'new-deal', prompt: 'New Deal', answer: 'Programs created in response to the Great Depression' },
      { id: 'united-nations', prompt: 'United Nations', answer: 'International group formed after World War II' },
      { id: 'federalism', prompt: 'Federalism', answer: 'Power shared between national and state governments' },
      { id: 'checks-balances', prompt: 'Checks and balances', answer: 'System that prevents one branch from taking too much power' }
    ]
  }
];

function hashString(value) {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return Math.abs(hash >>> 0);
}

export function getAllDecks() {
  return STUDY_DECKS;
}

export function getDeckById(deckId) {
  return STUDY_DECKS.find((deck) => deck.id === deckId) ?? STUDY_DECKS[0];
}

export function getDailyChallenge(dateKey) {
  const seed = hashString(dateKey);
  const deck = STUDY_DECKS[seed % STUDY_DECKS.length];
  const mode = Math.floor(seed / STUDY_DECKS.length) % 2 === 0 ? 'match' : 'flash';

  return {
    dateKey,
    deckId: deck.id,
    mode,
    deckTitle: deck.title
  };
}
