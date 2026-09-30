/**
 * Cache keys, built in one place so the list and detail queries can never
 * disagree about what identifies a result.
 */
export const queryKeys = {
  launches: ({ search, ordering }) => ['launches', { search, ordering }],
  launch: (id) => ['launch', id],
};
