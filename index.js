require('dotenv').config();
const dns = require('dns');
const url = require('url');
const express = require('express');
const cors = require('cors');
const app = express();
const mongoose = require('mongoose');
const urlparser = require('url')
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

// Basic Configuration
const port = process.env.PORT || 3000;

let urlSchema = new mongoose.Schema({
  original_url: { type: String, required: true },
  short_url: { type: Number, required: true }
})

const urls = mongoose.model('URL', urlSchema)

app.use(cors());

// Body parser middleware - REQUIRED to read req.body
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use('/public', express.static(`${process.cwd()}/public`));

app.get('/', function(req, res) {
  res.sendFile(process.cwd() + '/views/index.html');
});

const urlInvalid = (inputUrl) => {
  try {
    const parsedUrl = new URL(inputUrl);
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return true
    }
    return false;
  } catch (err) {
    return true;
  }
}

// Your first API endpoint
app.post('/api/shorturl', function(req, res) {
  let inputUrl = req.body.url

  let parsedUrl;
  try {
    parsedUrl = new URL(inputUrl);
  } catch (err) {
    return res.json({ error: 'invalid url' });
  }

  if (urlInvalid(inputUrl)) {
    return res.json({ error: 'invalid url' })
  }

  const dnslookup = dns.lookup(parsedUrl.hostname, async (err, address) => {
    if (!address) {
      return res.json({ error: 'invalid url' })
    } else {
      const urlCount = await urls.countDocuments({})
      const urlDoc = new urls({
        original_url: inputUrl, 
        short_url: urlCount
      })

      await urlDoc.save()
      res.json({ 
        original_url: inputUrl,
        short_url: urlCount
        });
      }
  });
});

app.get('/api/shorturl/:short_url', async (req, res) => {
  const shorturl = req.params.short_url
  const urlDoc = await urls.findOne({ short_url: +shorturl })
  if (urlDoc) {
    res.redirect(urlDoc.original_url)
  } else {
    res.json({ error: 'No short URL found' })
  }
})

app.listen(port, function() {
  console.log(`Listening on port ${port}`);
});
