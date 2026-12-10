// Turns what a person has done on TicketShow into a weighted list of genres,
// then ranks films by how well they match. Pure functions, no database access.

// TMDB's movie genre ids (https://developer.themoviedb.org/reference/genre-movie-list)
export const TMDB_GENRES: { id: number; name: string }[] = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'History' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Science Fiction' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' },
];

const GENRE_IDS = new Set(TMDB_GENRES.map((g) => g.id));

// Words people type in search that mean a genre
const GENRE_WORDS: Record<string, number> = {
  ...Object.fromEntries(TMDB_GENRES.map((g) => [g.name.toLowerCase(), g.id])),
  'sci-fi': 878,
  scifi: 878,
  'sci fi': 878,
  animated: 16,
  cartoon: 16,
  funny: 35,
  comedies: 35,
  scary: 27,
  suspense: 53,
  romantic: 10749,
  love: 10749,
  detective: 9648,
  murder: 80,
  gangster: 80,
  superhero: 28,
  kids: 10751,
};

// How much each signal counts. Choosing a genre outright says the most;
// paying for a ticket says more than saving a favourite or searching.
export const WEIGHTS = {
  chosenGenre: 3,
  bookedMovie: 2,
  favoriteMovie: 1.5,
  searchedGenreWord: 2,
  searchedTitle: 1,
};

type MovieLike = { _id?: string; title?: string; genres?: { id: number; name?: string }[] };

export type TasteInput = {
  chosenGenres?: number[];
  bookedMovies?: MovieLike[];
  favoriteMovies?: MovieLike[];
  searches?: string[];
  catalog?: MovieLike[]; // films on the site, used to read genres from searched titles
};

export type Taste = {
  weights: Map<number, number>;
  topGenres: { id: number; name: string }[];
  signals: { chosen: number; booked: number; favorites: number; searches: number };
};

const genreIdsOf = (movie: MovieLike) =>
  (movie?.genres || []).map((g) => Number(g?.id)).filter((id) => GENRE_IDS.has(id));

export const genreName = (id: number) => TMDB_GENRES.find((g) => g.id === id)?.name || '';

export const buildTasteProfile = (input: TasteInput): Taste => {
  const weights = new Map<number, number>();
  const add = (id: number, amount: number) => {
    if (GENRE_IDS.has(id)) weights.set(id, (weights.get(id) || 0) + amount);
  };

  const chosen = (input.chosenGenres || []).filter((id) => GENRE_IDS.has(Number(id)));
  chosen.forEach((id) => add(Number(id), WEIGHTS.chosenGenre));

  (input.bookedMovies || []).forEach((m) => genreIdsOf(m).forEach((id) => add(id, WEIGHTS.bookedMovie)));
  (input.favoriteMovies || []).forEach((m) =>
    genreIdsOf(m).forEach((id) => add(id, WEIGHTS.favoriteMovie)),
  );

  const searches = (input.searches || []).map((s) => String(s).toLowerCase().trim()).filter(Boolean);
  for (const term of searches) {
    const genreWord = Object.keys(GENRE_WORDS).find(
      (word) => term === word || term.split(/\s+/).includes(word),
    );
    if (genreWord) {
      add(GENRE_WORDS[genreWord], WEIGHTS.searchedGenreWord);
      continue;
    }
    if (term.length < 3) continue;
    const matched = (input.catalog || []).find((m) => m.title?.toLowerCase().includes(term));
    if (matched) genreIdsOf(matched).forEach((id) => add(id, WEIGHTS.searchedTitle));
  }

  const topGenres = [...weights.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => ({ id, name: genreName(id) }));

  return {
    weights,
    topGenres,
    signals: {
      chosen: chosen.length,
      booked: input.bookedMovies?.length || 0,
      favorites: input.favoriteMovies?.length || 0,
      searches: searches.length,
    },
  };
};

// Genre match decides the order; a film's rating only breaks near-ties.
// Dividing by sqrt(genre count) stops films tagged with every genre from winning.
export const scoreMovie = (genreIds: number[], rating: number, taste: Taste) => {
  const ids = genreIds.filter((id) => GENRE_IDS.has(id));
  const match = ids.reduce((sum, id) => sum + (taste.weights.get(id) || 0), 0);
  const normalised = ids.length ? match / Math.sqrt(ids.length) : 0;
  return normalised + (Number(rating) || 0) * 0.05;
};

// A short, honest line saying why these films were picked
export const explainTaste = (taste: Taste) => {
  if (taste.topGenres.length === 0) {
    return 'Popular right now. Pick a few genres you like to tune these.';
  }
  const names = taste.topGenres.map((g) => g.name);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  const from: string[] = [];
  if (taste.signals.chosen) from.push('genres you picked');
  if (taste.signals.booked) from.push('your bookings');
  if (taste.signals.favorites) from.push('your favourites');
  if (taste.signals.searches) from.push('your searches');
  const basis = from.length > 1 ? `${from.slice(0, -1).join(', ')} and ${from.at(-1)}` : from[0];
  return `Because you like ${list}, based on ${basis}.`;
};
