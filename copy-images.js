const fs = require('fs');

// For the main comparison page, copy pairs of original and cropped
const contentHeroFiles = fs.readdirSync('../contentHeroMobile');
const quarterCardFiles = fs.readdirSync('../backup-quarterCard');

// Find photosets that have both original and cropped versions
const photosets = new Map();
contentHeroFiles.forEach(file => {
  const match = file.match(/photoset-(\d+)-/);
  if (match) {
    const id = match[1];
    if (!photosets.has(id)) {
      photosets.set(id, { original: null, cropped: null });
    }
    if (file.includes('_cropped')) {
      photosets.get(id).cropped = file;
    } else {
      photosets.get(id).original = file;
    }
  }
});

// Get all valid photosets and shuffle them randomly
const validPhotosets = [];
for (let [id, files] of photosets) {
  if (files.original && files.cropped) {
    validPhotosets.push([id, files]);
  }
}

// Shuffle array randomly
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

const shuffledPhotosets = shuffle(validPhotosets);
console.log(`Found ${validPhotosets.length} valid photosets, shuffled randomly`);

// Copy 200 random pairs (original + cropped) for the main page
console.log('Copying 200 random pairs for main comparison page...');
let count = 0;
for (let [id, files] of shuffledPhotosets) {
  if (count < 200) {
    fs.copyFileSync('../contentHeroMobile/' + files.original, 'public/images/' + files.original);
    fs.copyFileSync('../contentHeroMobile/' + files.cropped, 'public/images/' + files.cropped);
    count++;
    if (count % 20 === 0) console.log(`Progress: ${count}/200 pairs copied`);
  }
  if (count >= 200) break;
}

console.log('Total pairs copied for main page:', count);

// Now copy matching quarterCard files for the oldvsnew page
console.log('\nCopying for oldvsnew page...');
const quarterCardPhotosets = new Set();
quarterCardFiles.forEach(file => {
  const match = file.match(/photoset-(\d+)-/);
  if (match) {
    quarterCardPhotosets.add(match[1]);
  }
});

// Find 200 random photosets that exist in both contentHero (cropped) and quarterCard
const matchingPairs = [];
for (let [id, files] of validPhotosets) {
  if (files.cropped && quarterCardPhotosets.has(id)) {
    const qcFile = quarterCardFiles.find(f => f.includes(`photoset-${id}-`));
    if (qcFile) {
      matchingPairs.push({ id, files, qcFile });
    }
  }
}

// Shuffle the matching pairs randomly
const shuffledMatching = shuffle([...matchingPairs]);
console.log(`Found ${matchingPairs.length} matching pairs, shuffled randomly`);

// Copy 200 random matching pairs
let oldvsNewCount = 0;
for (let { id, files, qcFile } of shuffledMatching) {
  if (oldvsNewCount < 200) {
    // Copy the cropped contentHero if not already copied
    if (!fs.existsSync('public/images/' + files.cropped)) {
      fs.copyFileSync('../contentHeroMobile/' + files.cropped, 'public/images/' + files.cropped);
    }
    // Copy the quarterCard file
    fs.copyFileSync('../backup-quarterCard/' + qcFile, 'public/quarterCard/' + qcFile);
    oldvsNewCount++;
    if (oldvsNewCount % 20 === 0) console.log(`Progress: ${oldvsNewCount}/200 quarterCard pairs copied`);
  }
  if (oldvsNewCount >= 200) break;
}

console.log('Total pairs copied for oldvsnew:', oldvsNewCount);
console.log('\nDone!');