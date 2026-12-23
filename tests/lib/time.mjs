/* A moment in time as Firestore keeps it, shared by the pretend Firebase and the rules reader. */
export class TS { constructor(ms) { this.ms = ms; } }
export const ts = ms => new TS(ms);
