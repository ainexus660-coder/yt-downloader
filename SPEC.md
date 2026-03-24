# YouTube Video Downloader - Specification

## Project Overview
- **Project Name**: YouTube Video Downloader
- **Type**: Fullstack Web Application
- **Core Functionality**: Download YouTube videos in various formats/qualities
- **Target Users**: Users who want to save YouTube videos offline

## Tech Stack
- **Backend**: Node.js + Express
- **Download Engine**: yt-dlp (via node-yt-dlp)
- **Frontend**: Vanilla HTML/CSS/JS

## UI/UX Specification

### Layout Structure
- **Header**: App title with logo icon
- **Main Content**: 
  - Search input area with URL input
  - Video preview/info section
  - Format selection options
  - Download button
- **Footer**: Simple copyright text

### Visual Design
- **Color Palette**:
  - Background: #0f0f0f (dark)
  - Card/Surface: #1f1f1f
  - Primary Accent: #ff0000 (YouTube red)
  - Secondary: #ffffff
  - Text Primary: #ffffff
  - Text Secondary: #aaaaaa
  - Border: #333333
  - Success: #2ecc71

- **Typography**:
  - Font Family: 'Inter', system-ui, sans-serif
  - Heading: 28px bold
  - Body: 14px regular
  - Input: 16px

- **Spacing**: 
  - Container max-width: 800px
  - Padding: 24px
  - Gap between elements: 16px

### Components
1. **URL Input**: Full-width input with paste button, rounded corners
2. **Video Preview Card**: Thumbnail, title, duration, channel name
3. **Format Selector**: Dropdown with quality options (mp4 1080p, 720p, 480p, audio only)
4. **Download Button**: Primary action button with loading state
5. **Progress Bar**: Shows download progress
6. **Download Link**: Appears when ready with file size info

### Responsive Breakpoints
- Mobile: < 640px (single column, smaller padding)
- Desktop: >= 640px (centered card layout)

## Functionality Specification

### Core Features
1. **Video URL Input**: Accept YouTube video URLs
2. **Video Metadata Fetch**: Get video title, thumbnail, duration, available formats
3. **Format Selection**: Choose video quality or audio-only
4. **Download Processing**: Server-side download with progress
5. **File Delivery**: Stream file to client with proper headers

### API Endpoints
- `POST /api/info` - Get video metadata and available formats
- `POST /api/download` - Start download and stream file

### User Flow
1. User pastes YouTube URL
2. Click "Get Video Info" 
3. Preview shows video details
4. User selects format/quality
5. Click "Download" button
6. Progress bar shows status
7. File auto-downloads when complete

## Acceptance Criteria
- [ ] App loads without errors
- [ ] Can fetch video info from valid YouTube URL
- [ ] Shows video thumbnail, title, duration
- [ ] Format dropdown shows available options
- [ ] Download button initiates download
- [ ] Progress is shown during download
- [ ] File downloads successfully to user's device
