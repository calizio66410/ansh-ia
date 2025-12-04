const express = require('express');
const cors = require('cors');
const multer = require('multer');
const axios = require('axios');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3000;

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    if (!req.savedFiles) {
      req.savedFiles = [];
    }
    req.savedFiles.push({
      originalname: file.originalname,
      filename: uniqueName,
      size: file.size,
    });
    cb(null, uniqueName);
  },
});
const upload = multer({ storage: storage });

// Enable all CORS requests
app.use(cors());

// Serve static files from the 'uploads' directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve the main index.html file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// File upload endpoint
app.post('/upload', upload.array('files'), (req, res) => {
  res.json({
    message: 'Files uploaded successfully!',
    files: req.savedFiles,
  });
});

// API tester proxy endpoint
app.post('/api-test', express.json(), async (req, res) => {
  const { url, method, data } = req.body;

  try {
    const response = await axios({
      method,
      url,
      data,
    });
    res.json({
      status: response.status,
      headers: response.headers,
      data: response.data,
    });
  } catch (error) {
    if (error.response) {
      res.status(error.response.status).json({
        status: error.response.status,
        headers: error.response.headers,
        data: error.response.data,
      });
    } else {
      res.status(500).json({
        message: 'An error occurred while testing the API.',
        error: error.message,
      });
    }
  }
});

app.listen(port, () => {
  console.log(`CORS Liberator server listening at http://localhost:${port}`);
});