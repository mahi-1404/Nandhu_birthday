/* =====================================================================
   THIS IS THE ONLY FILE YOU NEED TO EDIT.

   How to edit
   - Change only the words between the "quote marks". Keep the quotes and commas.
   - Lines marked  // CHANGE ME  are placeholder words. Make them your own.
   - Save the file, then refresh the page in the browser.
   - To use a " inside a sentence, write it as \"

   Short codes you can use inside any sentence
   {nick} = nickname    {name} = full name    {from} = your name
   {age}  = new age     {oldAge} = age before the birthday
   ===================================================================== */

window.BIRTHDAY = {

  /* ---------- THE BASICS ---------- */
  name: "Namratha",
  nickname: "Nandhu",
  birthDate: "30-12-2002",      // day-month-year
  age: 24,                      // the age they are turning
  showAge: true,                // false hides the age and skips the age section
  from: "Mahi",

  /* ---------- MUSIC ---------- */
  // Put your MP3 in the "music" folder and write its name here, for example "our-song.mp3".
  // Leave it empty "" if there is no song.
  song: "",                                                                   // CHANGE ME
  // With no song, the page plays a soft music-box "Happy Birthday". false = stay silent.
  musicBox: true,

  /* ---------- 1. OPENING ---------- */
  opening: {
    style: "lanterns",                        // "lanterns" = night sky, "curtain" = velvet curtain
    countdownLine: "turns {age} in",          // shown before the birthday
    countdownLineNoAge: "has a birthday in",  // used when showAge is false
    birthdayTitle: "Happy birthday, {nick}",  // shown once the birthday arrives
    birthdayLine: "Today is all yours. Something is waiting for you.", // CHANGE ME
    button: "Open the curtain",               // used by the curtain opening
    push: "Push the lantern up",              // used by the lantern opening
    pushNote: "then wait for {age}...",
    pushNoteNoAge: "and see where it goes",   // used when showAge is false
    stageNote: "every light tonight is for you",                         // CHANGE ME
  },

  /* ---------- 2. AGE MOMENT ---------- */
  ageMoment: {
    waiting: "wait for it...",
    next: "Keep pushing up for more",
    before: "{oldAge} was beautiful.",                            // CHANGE ME
    after: "{age} will be even better, {nick}!",                                // CHANGE ME
  },

  /* ---------- 3. PHOTO RIBBON ---------- */
  ribbon: {
    title: "Here is to your best year yet",                                // CHANGE ME
    wish: "Wishing you a year full of love, loud laughter, new adventures and big dreams coming true. Keep smiling that beautiful smile. The best is on its way!", // CHANGE ME
    signoff: "with all my heart, {from}",                                     // CHANGE ME
    photos: "all",   // "all" = every photo in the reel list below. Or choose some: ["02.jpg", "07.jpg"]
  },

  /* ---------- 4. POLAROID WALL ---------- */
  polaroids: {
    title: "The wall I would hang at home",                                   // CHANGE ME
    hint: "Three butterflies are carrying notes. Tap one to read it.",
    // Captions look best when they are short (about 25 letters or fewer).
    photos: [
      { photo: "01.jpg", caption: "my favourite place" },                     // CHANGE ME
      { photo: "17.jpg", caption: "flowers, meet flower" },                   // CHANGE ME
      { photo: "05.jpg", caption: "hold on tight" },                          // CHANGE ME
      { photo: "08.jpg", caption: "that smile, though" },                     // CHANGE ME
      { photo: "14.jpg", caption: "take me anywhere" },                       // CHANGE ME
      { photo: "09.jpg", caption: "too close? never" },                       // CHANGE ME
      { photo: "25.jpg", caption: "golden hour, golden you" },                       // CHANGE ME
      { photo: "06.jpg", caption: "look at us" },                             // CHANGE ME
      { photo: "29.jpg", caption: "right where I belong" },                   // CHANGE ME
      { photo: "16.jpg", caption: "partners in everything" },                 // CHANGE ME
    ],
    // One secret note for each butterfly.
    notes: [
      "You are so loved. Tap this butterfly any time you want to hear it again.", // CHANGE ME
      "You make ordinary days feel like something worth dressing up for.",    // CHANGE ME
      "This note is good for one long hug. It never expires.",                // CHANGE ME
    ],
  },

  /* ---------- 5. MAGAZINE ---------- */
  magazine: {
    title: "A magazine with only one star",                                   // CHANGE ME
    coverPhoto: "20.jpg",
    coverLines: [
      "The birthday issue",
      "Five reasons the room gets brighter",                                  // CHANGE ME
      "A letter from {from}",
    ],
    contentsPhoto: "37.jpg",
    openingPhoto: "30.jpg",
    openingQuote: "Some people light up a room. You warm it.",                // CHANGE ME

    memoriesTitle: "Favourite memories",
    // Replace these with three real memories of yours. Ideas: the day you met,
    // a time you could not stop laughing, one perfect day together.
    memories: [
      { title: "The first hello", text: "One small hello, and look how much came after it. I am so glad it happened." },          // CHANGE ME
      { title: "Every time we laughed", text: "The kind of laughing that hurts a little. I would replay all of it." },            // CHANGE ME
      { title: "The quiet days", text: "Nothing special was planned, and you were there. That was more than enough." },           // CHANGE ME
    ],
    memoryPhotos: ["26.jpg", "28.jpg"],

    momentsTitle: "Beautiful moments",
    // Each moment fills two pages. The first photo gets a whole page, the next one or
    // two sit under the words. Add, remove or reorder them; the page numbers follow.
    moments: [
      { title: "Six yards of magic",                                                // CHANGE ME
        text: "Every saree looks like it was waiting for you. You just smile, and the whole picture is done.", // CHANGE ME
        photos: ["24.jpg", "23.jpg", "22.jpg"] },
      { title: "Up in the hills",                                                   // CHANGE ME
        text: "Clouds, green hills and a sky that goes on forever. And still, my eyes go straight to you.", // CHANGE ME
        photos: ["02.jpg", "42.jpg", "03.jpg"] },
      { title: "Colour on every wall",                                              // CHANGE ME
        text: "Painted walls, a giant turtle and bright flowers. You are still the brightest thing in the picture.", // CHANGE ME
        photos: ["15.jpg", "05.jpg", "16.jpg"] },
      { title: "Sunshine in pink",                                                  // CHANGE ME
        text: "The sun finds you every single time. I think it likes you as much as I do.", // CHANGE ME
        photos: ["32.jpg", "36.jpg"] },
      { title: "A green saree and a bike",                                          // CHANGE ME
        text: "One bike, one beautiful saree, and a selfie, because of course there is a selfie.", // CHANGE ME
        photos: ["14.jpg", "12.jpg", "11.jpg"] },
      { title: "Every face you make",                                               // CHANGE ME
        text: "The sweet one, the silly one, the laughing one. I would not delete a single picture.", // CHANGE ME
        photos: ["57.jpg", "56.jpg", "55.jpg"] },
    ],

    thingsTitle: "Five special things about {nick}",
    things: [
      { title: "Your smile", text: "It reaches your eyes first, then everyone else." },          // CHANGE ME
      { title: "Your kindness", text: "You give it quietly and never keep count." },             // CHANGE ME
      { title: "Your courage", text: "You dream big, and you go for it." },       // CHANGE ME
      { title: "Your laugh", text: "The best sound in any room." },                              // CHANGE ME
      { title: "Your heart", text: "There is always space in it for one more person." },         // CHANGE ME
    ],
    thingsPhoto: "35.jpg",

    letterTitle: "Dear {nick},",
    // Each line in quotes is one paragraph. Add or remove as many as you like.
    letter: [
      "Happy birthday. I wanted to give you something you could open again and again, so I made you this.",  // CHANGE ME
      "Thank you for being exactly who you are. You make every day brighter, often without even noticing.", // CHANGE ME
      "I hope this year is full of joy, adventures and things that make you proud. I will be right here, cheering the loudest for you.", // CHANGE ME
    ],
    letterSignoff: "Always yours,",                                           // CHANGE ME
    letterPhoto: "33.jpg",
    backCover: "To be continued, for many more birthdays.",                   // CHANGE ME
  },

  /* ---------- 6. THE SUN AND ITS PLANETS ---------- */
  zoom: {
    title: "One picture was never going to be enough",                        // CHANGE ME
    endLine: "My whole world goes around you",                                // CHANGE ME
    mainPhoto: "22.jpg",       // the sun in the middle
    // The square photos around it. 12 looks best (16 at most). The first 4 fly closest.
    photos: ["31.jpg", "05.jpg", "02.jpg", "11.jpg", "08.jpg", "27.jpg", "32.jpg", "04.jpg", "25.jpg", "16.jpg", "54.jpg", "17.jpg"],
  },

  /* ---------- 6B. EVERY PHOTO, GATHERING INTO A HEART ---------- */
  reel: {
    show: true,                 // false hides this section
    title: "So here is every one of them",                                    // CHANGE ME
    heartTitle: "And this is where I keep them",                              // CHANGE ME
    text: "All {photos} photos, in one heart. Tap any of them to see it big.",
    button: "Play them all",
    photos: [
      "23.jpg", "21.jpg", "38.jpg", "08.jpg", "10.jpg", "12.jpg", "41.jpg", "28.jpg", "42.jpg", "49.jpg",
      "57.jpg", "17.jpg", "36.jpg", "31.jpg", "06.jpg", "33.jpg", "50.jpg", "04.jpg", "01.jpg", "20.jpg",
      "15.jpg", "46.jpg", "51.jpg", "07.jpg", "40.jpg", "02.jpg", "19.jpg", "09.jpg", "22.jpg", "27.jpg",
      "47.jpg", "30.jpg", "43.jpg", "26.jpg", "11.jpg", "24.jpg", "18.jpg", "56.jpg", "05.jpg", "55.jpg",
      "52.jpg", "37.jpg", "03.jpg", "25.jpg", "29.jpg", "13.jpg", "44.jpg", "35.jpg", "48.jpg", "53.jpg",
      "34.jpg", "39.jpg", "32.jpg", "16.jpg", "14.jpg", "45.jpg", "54.jpg",
    ],
  },

  /* ---------- 7. PHOTO PUZZLE ---------- */
  hidden: {
    hint: "Put the pieces together. Who is it?",                              // CHANGE ME
    photo: "24.jpg",
    across: 3, down: 3,        // 3 x 3 = 9 pieces, easy. 4 x 4 is harder.
    words: ["Happy", "Birthday"],   // written in golden light when the puzzle is solved
  },

  /* ---------- 8. MIDNIGHT MESSAGES ---------- */
  chat: {
    title: "Your phone will not stop buzzing today",                          // CHANGE ME
    text: "Let the first messages be mine.",                                  // CHANGE ME
    wallpaper: "36.jpg",       // the photo on the phone screen
    // { text: "..." } is a message. { photo: "31.jpg" } sends a picture.
    messages: [
      { text: "Happy birthday {nick}!" },                                     // CHANGE ME
      { text: "I wanted to be the first one to say it." },                    // CHANGE ME
      { photo: "31.jpg" },
      { text: "Look at you. How is this even fair?" },                        // CHANGE ME
      { text: "Eat the cake. Take the photos. Do nothing useful today." },    // CHANGE ME
      { text: "And keep scrolling, there is a cake for you." },               // CHANGE ME
    ],
  },

  /* ---------- 9. ENDING ---------- */
  ending: {
    title: "Close your eyes and make a wish",
    hint: "Now press and hold to blow out all your candles.",
    finalShape: "photo",       // the gold dust becomes "photo" = her picture in gold specks, "number" = the big {age}
    finalTitle: "Happy birthday, {name}",
    finalMessage: "I hope every wish you just made is already on its way to you.", // CHANGE ME
    finalSignoff: "Love, {from}",                                             // CHANGE ME
  },
};
