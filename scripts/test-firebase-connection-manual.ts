
import fetch from 'node-fetch';

const config = {
  apiKey: "AIzaSyBJgfy6sgA5HyNhFZDuzAaMCi16UyDtazA",
  authDomain: "gamification-core.firebaseapp.com",
  databaseURL: "https://gamification-core-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "gamification-core",
  storageBucket: "gamification-core.firebasestorage.app",
  messagingSenderId: "187541389621",
  appId: "1:187541389621:web:3266a2c40e4b646c188c7c",
  measurementId: "G-558VYEG56R"
};

async function testFirebaseConnection() {
  console.log('Testing Firebase Connection...');
  console.log('Project ID:', config.projectId);

  // Test 1: Firestore (Default in Service)
  const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${config.projectId}/databases/(default)/documents?key=${encodeURIComponent(config.apiKey)}&pageSize=1`;
  console.log('Testing Firestore URL:', firestoreUrl);
  
  try {
    const res = await fetch(firestoreUrl);
    if (res.ok) {
      console.log('✅ Firestore Connection Successful');
    } else {
      console.error(`❌ Firestore Connection Failed: ${res.status} ${res.statusText}`);
      const text = await res.text();
      console.error('Response:', text);
    }
  } catch (error) {
    console.error('❌ Firestore Connection Error:', error);
  }

  // Test 2: Realtime Database (Since user provided databaseURL)
  const rtdbUrl = `${config.databaseURL}/.json?shallow=true&key=${encodeURIComponent(config.apiKey)}`; // shallow=true to just check access
  console.log('Testing RTDB URL:', rtdbUrl);

  try {
    const res = await fetch(rtdbUrl);
    if (res.ok) {
      console.log('✅ Realtime Database Connection Successful');
    } else {
      console.error(`❌ Realtime Database Connection Failed: ${res.status} ${res.statusText}`);
       const text = await res.text();
      console.error('Response:', text);
    }
  } catch (error) {
    console.error('❌ Realtime Database Connection Error:', error);
  }
}

testFirebaseConnection();
