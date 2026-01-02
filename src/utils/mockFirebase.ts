// Disable TypeScript checking for this mock utility
// because it intentionally uses untyped shapes and dynamic keys.
// @ts-nocheck

export const auth = {
  signInWithEmailAndPassword: async (email, password) => {
    console.log("Simulated signInWithEmailAndPassword", { email, password });
    if (email === "test@example.com" && password === "password") {
      return { user: { uid: "simulated-uid", email: email } };
    }
    throw new Error("Simulated authentication failed");
  },
  createUserWithEmailAndPassword: async (email, password) => {
    console.log("Simulated createUserWithEmailAndPassword", { email, password });
    if (email && password) {
      return { user: { uid: "simulated-new-uid", email: email } };
    }
    throw new Error("Simulated user creation failed");
  },
  signOut: async () => {
    console.log("Simulated signOut");
    return;
  },
  onAuthStateChanged: (callback) => {
    console.log("Simulated onAuthStateChanged");
    // Simulate a logged-in user after a delay
    setTimeout(() => {
      callback({ uid: "simulated-uid", email: "test@example.com", displayName: "Hugo Lloris", photoURL: "https://randomuser.me/api/portraits/men/36.jpg" });
    }, 1000);
    // Return an unsubscribe function
    return () => console.log("Simulated onAuthStateChanged unsubscribed");
  },
  currentUser: { uid: "simulated-uid", email: "test@example.com", displayName: "Hugo Lloris", photoURL: "https://randomuser.me/api/portraits/men/36.jpg" }, // Example current user
  sendPasswordResetEmail: async (email) => {
    console.log("Simulated sendPasswordResetEmail", { email });
    if (email === "test@example.com") {
      return;
    }
    throw new Error("Simulated password reset failed");
  },
  GoogleAuthProvider: {
    credential: (idToken, accessToken) => {
      console.log("Simulated GoogleAuthProvider.credential", { idToken, accessToken });
      return { type: "google", idToken, accessToken };
    },
  },
  signInWithCredential: async (credential) => {
    console.log("Simulated signInWithCredential", { credential });
    if (credential.type === "google") {
      return { user: { uid: "simulated-google-uid", email: "google@example.com", displayName: "Simulated Google User" } };
    }
    throw new Error("Simulated signInWithCredential failed");
  },
};

const MOCK_DATA = {
  users: {
    "simulated-uid": {
      displayName: "Hugo Lloris",
      photoURL: "https://randomuser.me/api/portraits/men/36.jpg",
      email: "test@example.com",
    }
  },
  events: {
    "event1": {
      title: "Concert de Rock",
      location: "123 Rue de la Musique, Paris",
      date: { toDate: () => new Date('2025-11-15T19:00:00') },
      userId: "simulated-uid",
      ticketModelId: "classic",
    },
    "event2": {
      title: "Festival de Jazz",
      location: "456 Avenue du Swing, Lyon",
      date: { toDate: () => new Date('2025-11-20T18:00:00') },
      userId: "simulated-uid",
      ticketModelId: "modern",
    },
    "event3": {
      title: "Théâtre Comédie",
      location: "789 Boulevard des Arts, Marseille",
      date: { toDate: () => new Date('2025-12-01T20:00:00') },
      userId: "simulated-uid",
      ticketModelId: "neon",
    }
  },
  user_tickets: {
    'ticket-1': {
      userId: 'simulated-uid',
      eventId: 'event1',
      ticketCategoryId: 'standard',
      quantity: 2,
      purchaseDate: { toDate: () => new Date() },
      ticketId: 'TICKET-12345',
      ticketType: 'Standard',
    },
    'ticket-2': {
      userId: 'simulated-uid',
      eventId: 'event2',
      ticketCategoryId: 'vip',
      quantity: 1,
      purchaseDate: { toDate: () => new Date() },
      ticketId: 'TICKET-67890',
      ticketType: 'VIP',
    },
    'ticket-3': {
      userId: 'simulated-uid',
      eventId: 'event3',
      ticketCategoryId: 'standard',
      quantity: 3,
      purchaseDate: { toDate: () => new Date() },
      ticketId: 'TICKET-11223',
      ticketType: 'Standard',
    },
  }
}


export const db = {
  collection: (path) => {
    console.log("Simulated firestore.collection", path);
    const collectionRef = {
      doc: (id) => {
        console.log("Simulated firestore.collection.doc", id);
        const docRef = {
          id,
          path,
          get: async () => {
            console.log("Simulated firestore.collection.doc.get", id);
            if (MOCK_DATA[path] && MOCK_DATA[path][id]) {
              return {
                exists: true,
                data: () => MOCK_DATA[path][id],
              };
            }
            return { exists: false, data: () => undefined };
          },
          set: async (data) => {
            console.log("Simulated firestore.collection.doc.set", id, data);
            if (!MOCK_DATA[path]) MOCK_DATA[path] = {};
            MOCK_DATA[path][id] = data;
            return;
          },
          update: async (data) => {
            console.log("Simulated firestore.collection.doc.update", id, data);
            if (MOCK_DATA[path] && MOCK_DATA[path][id]) {
              const currentData = MOCK_DATA[path][id];
              const newData = { ...currentData };
              for (const key in data) {
                if (data[key] && typeof data[key] === 'object' && (data[key]._arrayUnion || data[key]._arrayRemove)) {
                  if (data[key]._arrayUnion) {
                    const existingArray = new Set(newData[key] || []);
                    existingArray.add(data[key]._arrayUnion);
                    newData[key] = Array.from(existingArray);
                  } else if (data[key]._arrayRemove) {
                    const existingArray = new Set(newData[key] || []);
                    existingArray.delete(data[key]._arrayRemove);
                    newData[key] = Array.from(existingArray);
                  }
                } else {
                  newData[key] = data[key];
                }
              }
              MOCK_DATA[path][id] = newData;
            }
            return;
          },
          delete: async () => {
            console.log("Simulated firestore.collection.doc.delete", id);
            if (MOCK_DATA[path] && MOCK_DATA[path][id]) {
              delete MOCK_DATA[path][id];
            }
            return;
          },
          onSnapshot: (callback) => {
            console.log("Simulated firestore.collection.doc.onSnapshot", id);
            if (MOCK_DATA[path] && MOCK_DATA[path][id]) {
              callback({
                exists: true,
                data: () => MOCK_DATA[path][id],
              });
            } else {
              callback({ exists: false, data: () => undefined });
            }
            return () => console.log("Simulated doc onSnapshot unsubscribed");
          },
        };
        return docRef;
      },
      add: async (data) => {
        console.log("Simulated firestore.collection.add", data);
        const newId = `simulated-${path}-${Date.now()}`;
        if (!MOCK_DATA[path]) MOCK_DATA[path] = {};
        MOCK_DATA[path][newId] = data;
        return { id: newId };
      },
      where: (field, op, value) => {
        // This is a simplified where clause for the user_tickets collection
        console.log(`Simulated where: ${field} ${op} ${value}`);
        collectionRef.get = async () => {
          if (path === 'user_tickets' && field === 'userId' && op === '==') {
            const userTickets = Object.entries(MOCK_DATA.user_tickets).filter(([id, ticket]) => ticket.userId === value);
            return {
              docs: userTickets.map(([id, ticket]) => ({ id: id, data: () => ticket })),
              forEach: (callback) => userTickets.forEach(([id, ticket]) => callback({ id: id, data: () => ticket })),
              size: userTickets.length,
            };
          }
          return { docs: [], forEach: () => {}, size: 0 };
        }
        return collectionRef;
      },
      orderBy: () => collectionRef,
      get: async () => {
        console.log("Simulated firestore.collection.get (default)", path);
        const collectionData = MOCK_DATA[path] || {};
        const docs = Object.keys(collectionData).map(id => ({
          id: id,
          data: () => collectionData[id]
        }));
        
        return {
          docs: docs,
          forEach: (callback) => docs.forEach(callback),
          size: docs.length,
        };
      },
      onSnapshot: (callback) => {
        console.log("Simulated firestore.collection.onSnapshot", path);
        const collectionData = MOCK_DATA[path] || {};
        const docs = Object.keys(collectionData).map(id => ({
          id: id,
          data: () => collectionData[id]
        }));

        callback({
          docs: docs,
          forEach: (forEachCallback) => {
            docs.forEach(forEachCallback);
          },
        });
        return () => console.log("Simulated onSnapshot unsubscribed");
      },
      FieldValue: { // Ajout de FieldValue
        arrayUnion: (value) => {
          console.log("Simulated FieldValue.arrayUnion", value);
          return { _arrayUnion: value }; 
        },
        arrayRemove: (value) => {
          console.log("Simulated FieldValue.arrayRemove", value);
          return { _arrayRemove: value }; 
        },
      },
    };
    return collectionRef;
  },
  batch: () => {
    console.log("Simulated firestore.batch");
    const writes = [];
    return {
      set: (docRef, data) => {
        console.log("Simulated batch.set", docRef.id, data);
        writes.push({ type: "set", docRef, data });
      },
      update: (docRef, data) => {
        console.log("Simulated batch.update", docRef.id, data);
        writes.push({ type: "update", docRef, data });
      },
      delete: (docRef) => {
        console.log("Simulated batch.delete", docRef.id);
        writes.push({ type: "delete", docRef });
      },
      commit: async () => {
        console.log("Simulated batch.commit", writes);
        // Apply writes to the mock data store
        for (const w of writes) {
          const { type, docRef, data } = w;
          const p = docRef && docRef.path;
          const id = docRef && docRef.id;
          if (!p || !id) {
            console.log("batch.commit: missing docRef.path or id", docRef);
            continue;
          }
          if (type === "set") {
            if (!MOCK_DATA[p]) MOCK_DATA[p] = {};
            MOCK_DATA[p][id] = data;
          } else if (type === "update") {
            if (!MOCK_DATA[p]) MOCK_DATA[p] = {};
            MOCK_DATA[p][id] = { ...(MOCK_DATA[p][id] || {}), ...data };
          } else if (type === "delete") {
            if (MOCK_DATA[p] && MOCK_DATA[p][id]) delete MOCK_DATA[p][id];
          }
        }
        writes.length = 0;
        return Promise.resolve();
      },
    };
  },
  runTransaction: async (updateFunction) => {
    console.log("Simulated firestore.runTransaction");
    // Simulate a transaction. For a mock, we can just execute the function directly.
    // In a real scenario, you'd manage concurrency and retries.
    const transaction = {
      get: async (docRef) => {
        console.log("Simulated transaction.get", docRef.id);
        // Simulate fetching a document within a transaction
        return docRef.get(); // Re-use the existing doc.get() mock
      },
      update: (docRef, data) => {
        console.log("Simulated transaction.update", docRef.id, data);
        // In a real scenario, this would stage an update within the transaction
        docRef.update(data); // Re-use the existing doc.update() mock
      },
      set: (docRef, data) => {
        console.log("Simulated transaction.set", docRef.id, data);
        docRef.set(data); // Re-use the existing doc.set() mock
      },
    };
    await updateFunction(transaction);
    return Promise.resolve();
  },
};

export const firestore = db; // firestore is the same as db in this mock

export const storageRef = {
  ref: (path) => {
    console.log("Simulated storage.ref", path);
    return {
      putFile: async (file) => {
        console.log("Simulated storage.ref.putFile", path, file);
        return { state: "success", downloadURL: `simulated-url/${path}` };
      },
      getDownloadURL: async () => {
        console.log("Simulated storage.ref.getDownloadURL", path);
        return `simulated-url/${path}`;
      },
    };
  },
};

export const firebaseApp = {
  auth: auth,
  GoogleAuthProvider: auth.GoogleAuthProvider,
  // Mock app methods if needed
};