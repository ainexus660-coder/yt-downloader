require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const { execSync, spawn } = require('child_process');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const tempDir = path.join(__dirname, 'temp');
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

const logger = {
  info: (...args) => console.log(`[${new Date().toISOString()}] INFO:`, ...args),
  error: (...args) => console.error(`[${new Date().toISOString()}] ERROR:`, ...args)
};

function cleanupTempFiles() {
  try {
    const files = fs.readdirSync(tempDir);
    const now = Date.now();
    const maxAge = 1000 * 60 * 60;

    files.forEach(file => {
      const filePath = path.join(tempDir, file);
      const stat = fs.statSync(filePath);
      if (now - stat.mtimeMs > maxAge) {
        fs.unlinkSync(filePath);
        logger.info(`Deleted old temp file: ${file}`);
      }
    });
  } catch (err) {
    logger.error('Cleanup error:', err.message);
  }
}

setInterval(cleanupTempFiles, 1000 * 60 * 30);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/api/info', async (req, res) => {
  const { url } = req.body;
  
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  try {
    const ytDlpPath = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp';
    
    const proc = spawn(ytDlpPath, [
      '--dump-json',
      '--no-download',
      '--no-playlist',
      '--no-warnings',
      url
    ]);

    let data = '';
    
    proc.stdout.on('data', (chunk) => {
      data += chunk;
    });

    proc.on('close', (code) => {
      if (code !== 0) {
        logger.error('yt-dlp info failed for:', url);
        return res.status(400).json({ error: 'Failed to fetch video info' });
      }

      try {
        const info = JSON.parse(data);
        const formats = [];
        
        const videoFormats = info.formats || [];
        
        const qualityMap = {
          '137': { height: 1080, label: '1080p MP4' },
          '136': { height: 720, label: '720p MP4' },
          '135': { height: 480, label: '480p MP4' },
          '134': { height: 360, label: '360p MP4' },
          '140': { height: 0, label: 'Audio Only (M4A)' }
        };
        
        const addedFormats = new Set();
        
        ['137', '136', '135', '134', '140'].forEach(formatId => {
          const format = videoFormats.find(f => f.format_id === formatId);
          if (format && !addedFormats.has(formatId)) {
            formats.push({
              format_id: format.format_id,
              label: qualityMap[formatId].label,
              height: qualityMap[formatId].height,
              ext: format.ext,
              filesize: format.filesize || format.filesize_approx
            });
            addedFormats.add(formatId);
          }
        });

        res.json({
          title: info.title,
          thumbnail: info.thumbnail,
          duration: info.duration,
          channel: info.channel,
          description: info.description?.substring(0, 200),
          formats: formats
        });
      } catch (e) {
        logger.error('Parse error:', e.message);
        res.status(400).json({ error: 'Failed to parse video info' });
      }
    });

    proc.on('error', (err) => {
      logger.error('yt-dlp not found:', err.message);
      res.status(500).json({ error: 'yt-dlp not found. Please install yt-dlp.' });
    });

  } catch (err) {
    logger.error('Info error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/download', async (req, res) => {
  const { url, format_id } = req.body;
  
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  const timestamp = Date.now();
  const outputPath = path.join(tempDir, `video_${timestamp}.mp4`);
  
  try {
    const ytDlpPath = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp';
    
    let format = format_id;
    
    if (format === '140') {
      format = '140';
    } else if (format && format !== 'best') {
      format = `${format}+140`;
    }
    
    const args = [
      '-f', format || 'best',
      '-o', `"${outputPath}"`,
      '--no-playlist',
      '--no-warnings',
      '--merge-output-format', 'mp4',
      url
    ];

    logger.info('Downloading:', url, 'format:', format);

    execSync(`${ytDlpPath} ${args.join(' ')}`, { stdio: 'pipe' });

    let filePath = outputPath;
    if (!fs.existsSync(filePath)) {
      const files = fs.readdirSync(tempDir).filter(f => f.startsWith(`video_${timestamp}`));
      if (files.length === 0) {
        logger.error('No output file for:', url);
        return res.status(400).json({ error: 'Download failed - no output file' });
      }
      filePath = path.join(tempDir, files[0]);
    }
    
    const stat = fs.statSync(filePath);
    
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', stat.size);

    const fileStream = fs.createReadStream(filePath);
    
    fileStream.pipe(res);
    
    fileStream.on('end', () => {
      try {
        fs.unlinkSync(filePath);
      } catch(e) {}
    });

    fileStream.on('error', (err) => {
      logger.error('Stream error:', err.message);
      try { fs.unlinkSync(filePath); } catch(e) {}
    });

  } catch (err) {
    logger.error('Download error:', err.message);
    res.status(500).json({ error: err.message || 'Download failed' });
  }
});

app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Temp directory: ${tempDir}`);
});
