const maxCount = 4;
const pokemonList = Array.from({length: 150}, (_, i) => ({pokemon: {url: `url/1001/`}})); 
const usedIndices = new Set();
const promises = [];
let iters = 0;
while (promises.length < maxCount && usedIndices.size < pokemonList.length) {
  iters++;
  const randIndex = Math.floor(Math.random() * pokemonList.length);
  if (!usedIndices.has(randIndex)) {
    usedIndices.add(randIndex);
    const id = 1001;
    if (id <= 1000) {
      promises.push(1);
    }
  }
}
console.log("End", iters, promises.length, usedIndices.size);
