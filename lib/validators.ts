import {z} from 'zod';
import {Filter} from 'bad-words';
export const displayNameSchema=z.string().regex(/^[A-Za-z0-9_]{3,20}$/,'Use 3–20 letters, numbers or underscores');
export function cleanDisplayName(value:unknown){const name=displayNameSchema.parse(value);if(new Filter().isProfane(name))throw Error('Please choose a different display name');return name}
