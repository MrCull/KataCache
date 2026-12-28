1. Start with an empty object and go through the items once. What do you need to do the first time you meet a key?
2. If the key has no array yet, create one. Then push the item into the key's array, whether it's new or not.
3. Every ordinary object already answers to a few names, such as `constructor`. Ask whether the object has the key as its **own** property (`Object.hasOwn`), or start from an object that inherits nothing (`Object.create(null)`).
