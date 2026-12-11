/**
 * Info sessions dated before this are last year's. They stay hidden from the public
 * and closed to registration until the 2027 session picks are applied, which moves
 * them to their new dates. Session dates are "YYYY-MM-DD", so they compare as strings.
 */
export const SEASON_START = '2027-01-01';

export const isCurrentSeason = (sessionDate: string) => sessionDate >= SEASON_START;
