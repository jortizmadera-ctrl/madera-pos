# Security policy

If you find a security problem in Madera POS, please **do not open a public issue**. Email **actuallyindexpos@gmail.com** with what you found and how to reproduce it. You will get a reply as soon as possible.

Please don't test against other people's businesses or data. Use the practice mode ("Try it on this device first") or your own Firebase project.

The Firebase web settings in `config.js` are public by design and are not a vulnerability. Each business's data is protected by Firestore security rules.
