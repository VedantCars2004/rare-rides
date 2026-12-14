export function pointsForRarity(rarity:number){if(!Number.isInteger(rarity)||rarity<1||rarity>10)throw Error('Rarity must be an integer from 1 through 10');return rarity*rarity}
export function normalizedName(name:string){return name.trim().toLowerCase().replace(/\s+/g,' ')}
