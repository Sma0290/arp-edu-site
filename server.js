const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize SQLite DB
const dbPath = path.join(__dirname, 'quiz_v2.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    
    // Create Tables
    db.serialize(() => {
      db.run(`CREATE TABLE IF NOT EXISTS questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        question TEXT NOT NULL,
        options TEXT NOT NULL,
        correctIndex INTEGER NOT NULL
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL,
        score INTEGER NOT NULL,
        total INTEGER NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      // Seed questions if empty
      db.get('SELECT count(*) as count FROM questions', (err, row) => {
        if (!err && row.count === 0) {
          const stmt = db.prepare('INSERT INTO questions (question, options, correctIndex) VALUES (?, ?, ?)');
          const seedData = [
            { q: "What does ARP stand for?", opts: ["Address Resolution Protocol", "Advanced Routing Process", "Address Recognition Path", "Application Routing Protocol"], ans: 0 },
            { q: "Which of the following does ARP map?", opts: ["MAC to IP", "IP to MAC", "IP to Domain Name", "Domain Name to MAC"], ans: 1 },
            { q: "What type of address is a MAC address?", opts: ["Logical Address", "Network Address", "Physical Address", "Routing Address"], ans: 2 },
            { q: "How are ARP Requests transmitted on a local network?", opts: ["Unicast", "Multicast", "Broadcast", "Anycast"], ans: 2 },
            { q: "Which type of ARP is used when a router answers for a host?", opts: ["Gratuitous ARP", "Reverse ARP", "Inverse ARP", "Proxy ARP"], ans: 3 },
            { q: "What size is the MAC address retrieved by ARP in an Ethernet network?", opts: ["32 bits", "64 bits", "128 bits", "48 bits"], ans: 3 },
            { q: "Which protocol replaced ARP in IPv6?", opts: ["DHCPv6", "NDP (Neighbor Discovery Protocol)", "ICMPv6", "RARP"], ans: 1 },
            { q: "In an ARP Packet, what does an Operation code of 2 signify?", opts: ["ARP Request", "ARP Reply", "RARP Request", "Gratuitous ARP"], ans: 1 },
            { q: "What happens if an ARP Request does not receive a reply?", opts: ["The packet is routed anyway", "The computer sends a ping", "The IP packet is dropped/discarded", "The MAC address defaults to 00:00:00:00:00:00"], ans: 2 },
            { q: "Which device typically uses Proxy ARP?", opts: ["Unmanaged Switch", "Hub", "Router", "Wireless Access Point"], ans: 2 },
            { q: "Where does an Operating System store the IP-to-MAC mappings temporarily?", opts: ["Routing Table", "ARP Cache/Table", "DNS Cache", "MAC Address Table"], ans: 1 },
            { q: "What is an 'ARP Storm'?", opts: ["A security attack using spoofed IP addresses", "Excessive ARP broadcast traffic slowing down the network", "A weather phenomenon affecting wireless signals", "A specialized tool for scanning MAC addresses"], ans: 1 },
            { q: "If Computer A pings Computer B on a *different* network, whose MAC address does Computer A use ARP to find?", opts: ["Computer B's MAC", "The Default Gateway's MAC", "The DNS Server's MAC", "The Switch's MAC"], ans: 1 },
            { q: "What type of attack involves an attacker sending fake ARP replies?", opts: ["ARP Spoofing/Poisoning", "Smurf Attack", "Ping of Death", "DNS Spoofing"], ans: 0 },
            { q: "Which command clears the ARP cache in Windows?", opts: ["arp -clear", "arp -c", "arp -d", "arp -flush"], ans: 2 }
          ];
          
          seedData.forEach(item => {
            stmt.run(item.q, JSON.stringify(item.opts), item.ans);
          });
          stmt.finalize();
          console.log('Database seeded with 15 questions.');
        }
      });
    });
  }
});

// API Routes
app.get('/api/quiz', (req, res) => {
  // Select 5 random questions
  db.all('SELECT * FROM questions ORDER BY RANDOM() LIMIT 5', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    const questions = rows.map(r => ({
      id: r.id,
      question: r.question,
      options: JSON.parse(r.options),
      correctIndex: r.correctIndex
    }));
    res.json(questions);
  });
});

app.post('/api/score', (req, res) => {
  const { username, score, total } = req.body;
  if (!username || score === undefined || !total) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  db.run('INSERT INTO scores (username, score, total) VALUES (?, ?, ?)', [username, score, total], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ id: this.lastID, message: 'Score saved successfully' });
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://192.168.0.101:${PORT} (LAN bound)`);
});
