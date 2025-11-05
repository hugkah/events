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
      callback({ uid: "simulated-uid", email: "test@example.com", displayName: "Simulated User", photoURL: null });
    }, 1000);
    // Return an unsubscribe function
    return () => console.log("Simulated onAuthStateChanged unsubscribed");
  },
  currentUser: { uid: "simulated-uid", email: "test@example.com" }, // Example current user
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

export const db = {
  collection: (path) => {
    console.log("Simulated firestore.collection", path);
    const collectionRef = {
      doc: (id) => {
        console.log("Simulated firestore.collection.doc", id);
        const docRef = {
          get: async () => {
            console.log("Simulated firestore.collection.doc.get", id);
            // Simulate data retrieval
            if (path === "users" && id === "simulated-uid") {
              return {
                exists: true,
                data: () => ({
                  name: "Simulated User",
                  email: "test@example.com",
                }),
              };
            }
            if (path === "events" && id === "event1") { // Assuming "event1" is the eventId being checked
              return {
                exists: true,
                data: () => ({
                  title: "Simulated Event 1",
                  createdAt: new Date(),
                  userId: auth.currentUser.uid, // Match the current user\'s UID
                  ticketCategories: [
                    {
                      id: "ticket-cat-1-standard",
                      name: "Standard",
                      price: 10,
                      description: "Accès général",
                      availableQuantity: 50,
                      soldQuantity: 0,
                      features: ["Accès à l'événement"]
                    },
                    {
                      id: "ticket-cat-1-vip",
                      name: "VIP",
                      price: 50,
                      description: "Accès VIP avec avantages",
                      availableQuantity: 10,
                      soldQuantity: 0,
                      features: ["Accès à l'événement", "Accès lounge VIP"]
                    }
                  ]
                }),
              };
            }
            return { exists: false, data: () => undefined };
          },
          set: async (data) => {
            console.log("Simulated firestore.collection.doc.set", id, data);
            return;
          },
          update: async (data) => {
            console.log("Simulated firestore.collection.doc.update", id, data);
            return;
          },
          delete: async () => {
            console.log("Simulated firestore.collection.doc.delete", id);
            return;
          },
          onSnapshot: (callback) => {
            console.log("Simulated firestore.collection.doc.onSnapshot", id);
            // Simulate initial data for the document
            if (path === "events" && id === "event1") {
              callback({
                exists: true,
                data: () => ({
                  title: "Simulated Event 1",
                  createdAt: new Date(),
                  userId: auth.currentUser.uid,
                  authorizedUsers: ["simulated-uid-2"], // Example authorized user
                  ticketCategories: [
                    {
                      id: "ticket-cat-1-standard",
                      name: "Standard",
                      price: 10,
                      description: "Accès général",
                      availableQuantity: 50,
                      soldQuantity: 0,
                      features: ["Accès à l'événement"]
                    },
                    {
                      id: "ticket-cat-1-vip",
                      name: "VIP",
                      price: 50,
                      description: "Accès VIP avec avantages",
                      availableQuantity: 10,
                      soldQuantity: 0,
                      features: ["Accès à l'événement", "Accès lounge VIP"]
                    }
                  ]
                }),
              });
            } else {
              callback({ exists: false, data: () => undefined });
            }
            // Return an unsubscribe function
            return () => console.log("Simulated doc onSnapshot unsubscribed");
          },
        };
        return docRef;
      },
      add: async (data) => {
        console.log("Simulated firestore.collection.add", data);
        return { id: "simulated-doc-id" };
      },
      where: () => collectionRef, // Simple chaining, returns itself
      orderBy: () => collectionRef, // Simple chaining, returns itself
      get: async () => {
        console.log("Simulated firestore.collection.get", path);
        // Simulate a list of documents
        let docs = [];
        if (path === "events") {
          docs = [
            { id: "event1", data: () => ({ title: "Simulated Event 1", createdAt: new Date(), userId: auth.currentUser.uid, ticketCategories: [ { id: "ticket-cat-1-standard", name: "Standard", price: 10, description: "Accès général", availableQuantity: 50, soldQuantity: 0, features: ["Accès à l'événement"] }, { id: "ticket-cat-1-vip", name: "VIP", price: 50, description: "Accès VIP avec avantages", availableQuantity: 10, soldQuantity: 0, features: ["Accès à l'événement", "Accès lounge VIP"] } ] }) },
            { id: "event2", data: () => ({
              title: "Simulated Event 2",
              createdAt: new Date(),
              ticketCategories: [
                {
                  id: "ticket-cat-2-standard",
                  name: "General Admission",
                  price: 15,
                  description: "Entry to the event",
                  availableQuantity: 30,
                  soldQuantity: 0,
                  features: ["Entry"]
                },
                {
                  id: "ticket-cat-2-premium",
                  name: "Premium",
                  price: 60,
                  description: "Premium access with perks",
                  availableQuantity: 5,
                  soldQuantity: 0,
                  features: ["Entry", "Premium seating", "Complimentary drink"]
                }
              ]
            }) }
          ];
        }
        // Return an object with a forEach method
        return {
          docs: docs,
          forEach: (callback) => {
            docs.forEach(callback);
          },
        };
      },
      onSnapshot: (callback) => {
        console.log("Simulated firestore.collection.onSnapshot", path);
        // Simulate initial data
        let docs = [];
        if (path === "events") {
          docs = [
            { id: "event1", data: () => ({ title: "Simulated Event 1", createdAt: new Date(), userId: auth.currentUser.uid, ticketCategories: [ { id: "ticket-cat-1-standard", name: "Standard", price: 10, description: "Accès général", availableQuantity: 50, soldQuantity: 0, features: ["Accès à l'événement"] }, { id: "ticket-cat-1-vip", name: "VIP", price: 50, description: "Accès VIP avec avantages", availableQuantity: 10, soldQuantity: 0, features: ["Accès à l'événement", "Accès lounge VIP"] } ] }) },
            { id: "event2", data: () => ({
              title: "Simulated Event 2",
              createdAt: new Date(),
              ticketCategories: [
                {
                  id: "ticket-cat-2-standard",
                  name: "General Admission",
                  price: 15,
                  description: "Entry to the event",
                  availableQuantity: 30,
                  soldQuantity: 0,
                  features: ["Entry"]
                },
                {
                  id: "ticket-cat-2-premium",
                  name: "Premium",
                  price: 60,
                  description: "Premium access with perks",
                  availableQuantity: 5,
                  soldQuantity: 0,
                  features: ["Entry", "Premium seating", "Complimentary drink"]
                }
              ]
            }) }
          ];
        }
        // Pass an object with a forEach method
        callback({
          docs: docs,
          forEach: (forEachCallback) => {
            docs.forEach(forEachCallback);
          },
        });
        // Return an unsubscribe function
        return () => console.log("Simulated onSnapshot unsubscribed");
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
        // In a real scenario, you'd apply these writes to your mock data store.
        // For now, we just log them.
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