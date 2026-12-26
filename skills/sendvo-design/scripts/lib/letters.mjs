// The letters and fonts whose printed widths this tool knows.

const LETTERS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("") + "“”‘’–—•·…©®™°½¼¢£€ñáéíóúüçàèâêôäöÑÁÉÍÓÚÜÇ";

export { LETTERS };
