/** A random id for one action, so the server counts the same action only once */
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
