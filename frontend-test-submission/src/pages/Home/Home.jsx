
import React, { useState, useEffect } from 'react';
import './CSS/Home.css'

const createLoggingMiddleware = () => {
  return {
    log: (message, data = null) => {
      const timestamp = new Date().toISOString();
      const logEntry = {
        timestamp,
        message,
        data
      };
      
      console.log(JSON.stringify(logEntry));
      
      const logs = JSON.parse(localStorage.getItem('urlShortenerLogs') || '[]');
      logs.push(logEntry);
      localStorage.setItem('urlShortenerLogs', JSON.stringify(logs));
    }
  };
};

const logger = createLoggingMiddleware();

const generateShortCode = (length = 6) => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return result;
};

const isValidUrl = (string) => {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
};

const isValidShortCode = (code) => {
  const regex = /^[a-zA-Z0-9_-]{4,20}$/;
  return regex.test(code);
};

const URLShortener = () => {
  const [activeTab, setActiveTab] = useState('create');
  const [longUrl, setLongUrl] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [validity, setValidity] = useState(30);
  const [shortUrl, setShortUrl] = useState('');
  const [urls, setUrls] = useState([]);
  const [notification, setNotification] = useState({ show: false, message: '', error: false });

  useEffect(() => {
    const savedUrls = JSON.parse(localStorage.getItem('shortenedUrls') || '[]');
    setUrls(savedUrls);
    
    logger.log('Application loaded', { urlsCount: savedUrls.length });
  }, []);

  const showNotification = (message, isError = false) => {
    setNotification({ show: true, message, error: isError });
    setTimeout(() => setNotification({ show: false, message: '', error: false }), 3000);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!isValidUrl(longUrl)) {
      showNotification('Please enter a valid URL', true);
      logger.log('URL validation failed', { url: longUrl });
      return;
    }
    
    if (customCode && !isValidShortCode(customCode)) {
      showNotification('Short code must be 4-20 characters, alphanumeric with hyphens and underscores', true);
      logger.log('Custom short code validation failed', { customCode });
      return;
    }
    
    const shortCode = customCode || generateShortCode();
    const expirationTime = new Date().getTime() + (validity * 60 * 1000);
    
    // Check if short code is unique
    const existingUrls = JSON.parse(localStorage.getItem('shortenedUrls') || '[]');
    if (existingUrls.some(url => url.shortCode === shortCode)) {
      showNotification('This short code is already in use. Please choose another one.', true);
      logger.log('Short code collision detected', { shortCode });
      return;
    }
    
    const newUrl = {
      longUrl,
      shortCode,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(expirationTime).toISOString(),
      clicks: 0
    };
    
    const updatedUrls = [...existingUrls, newUrl];
    localStorage.setItem('shortenedUrls', JSON.stringify(updatedUrls));
    setUrls(updatedUrls);
    setShortUrl(`${window.location.origin}/${shortCode}`);
    
    logger.log('URL shortened successfully', newUrl);
    showNotification('URL shortened successfully!');
    
    setLongUrl('');
    setCustomCode('');
    setValidity(30);
  };

  const handleRedirect = (shortCode) => {
    const urlEntry = urls.find(url => url.shortCode === shortCode);
    
    if (!urlEntry) {
      showNotification('Short URL not found', true);
      logger.log('Redirect failed - short URL not found', { shortCode });
      return;
    }
    
    if (new Date(urlEntry.expiresAt) < new Date()) {
      showNotification('This short URL has expired', true);
      logger.log('Redirect failed - URL expired', { shortCode, expiresAt: urlEntry.expiresAt });
      return;
    }
    
    const updatedUrls = urls.map(url => 
      url.shortCode === shortCode 
        ? { ...url, clicks: url.clicks + 1, lastAccessed: new Date().toISOString() }
        : url
    );
    
    localStorage.setItem('shortenedUrls', JSON.stringify(updatedUrls));
    setUrls(updatedUrls);
    
    logger.log('Redirecting to original URL', { shortCode, longUrl: urlEntry.longUrl });
    
    window.location.href = urlEntry.longUrl;
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      showNotification('Copied to clipboard!');
    }).catch(err => {
      showNotification('Failed to copy to clipboard', true);
      logger.log('Copy to clipboard failed', { error: err.message });
    });
  };

  const deleteUrl = (shortCode) => {
    const updatedUrls = urls.filter(url => url.shortCode !== shortCode);
    localStorage.setItem('shortenedUrls', JSON.stringify(updatedUrls));
    setUrls(updatedUrls);
    
    showNotification('URL deleted successfully');
    logger.log('URL deleted', { shortCode });
  };

  return (
    <div>
      <header>
        <div className="container">
          <h1>URL Shortener</h1>
          <p className="subtitle">Shorten your long URLs quickly and easily</p>
        </div>
      </header>
      
      <div className="container">
        <div className="tabs">
          <div 
            className={`tab ${activeTab === 'create' ? 'active' : ''}`}
            onClick={() => setActiveTab('create')}
          >
            Create Short URL
          </div>
          <div 
            className={`tab ${activeTab === 'manage' ? 'active' : ''}`}
            onClick={() => setActiveTab('manage')}
          >
            Manage URLs
          </div>
        </div>
        
        {notification.show && (
          <div className={`notification ${notification.error ? 'error' : ''} show`}>
            {notification.message}
          </div>
        )}
        
        <div className={`tab-content ${activeTab === 'create' ? 'active' : ''}`}>
          <div className="card">
            <h2>Shorten a URL</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="longUrl">Long URL</label>
                <input
                  type="url"
                  id="longUrl"
                  value={longUrl}
                  onChange={(e) => setLongUrl(e.target.value)}
                  placeholder="https://example.com/very-long-url"
                  required
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="customCode">Custom Short Code (optional)</label>
                <input
                  type="text"
                  id="customCode"
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value)}
                  placeholder="my-custom-link"
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="validity">Validity Period (minutes)</label>
                <input
                  type="number"
                  id="validity"
                  value={validity}
                  onChange={(e) => setValidity(parseInt(e.target.value) || 30)}
                  min="1"
                />
              </div>
              
              <button type="submit">Shorten URL</button>
            </form>
            
            {shortUrl && (
              <div className="result-container">
                <div className="short-url">
                  Your shortened URL: <a href={shortUrl} onClick={(e) => {
                    e.preventDefault();
                    handleRedirect(shortUrl.split('/').pop());
                  }}>{shortUrl}</a>
                </div>
                <button onClick={() => copyToClipboard(shortUrl)}>
                  Copy to Clipboard
                </button>
              </div>
            )}
          </div>
        </div>
        
        <div className={`tab-content ${activeTab === 'manage' ? 'active' : ''}`}>
          <div className="card">
            <h2>Your Shortened URLs</h2>
            
            {urls.length === 0 ? (
              <p>You haven't created any shortened URLs yet.</p>
            ) : (
              <div className="url-list">
                {urls.map((url, index) => (
                  <UrlItem 
                    key={index} 
                    url={url} 
                    onRedirect={handleRedirect}
                    onCopy={copyToClipboard}
                    onDelete={deleteUrl}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      
      <footer>
        <div className="container">
          <p>URL Shortener Application &copy; 2023</p>
        </div>
      </footer>
    </div>
  );
};

const UrlItem = ({ url, onRedirect, onCopy, onDelete }) => {
  const [showStats, setShowStats] = useState(false);
  const shortUrl = `${window.location.origin}/${url.shortCode}`;
  
  const isExpired = new Date(url.expiresAt) < new Date();
  
  return (
    <div className="url-item">
      <div className="url-details">
        <div>
          <strong>{shortUrl}</strong>
          {isExpired && <span style={{color: '#f44336', marginLeft: '10px'}}>Expired</span>}
        </div>
        <div className="original-url" title={url.longUrl}>
          {url.longUrl.length > 60 ? `${url.longUrl.substring(0, 60)}...` : url.longUrl}
        </div>
        
        {showStats && (
          <div className="statistics">
            <div className="stat-item">
              <span className="stat-label">Created:</span>
              <span>{new Date(url.createdAt).toLocaleString()}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Expires:</span>
              <span>{new Date(url.expiresAt).toLocaleString()}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Clicks:</span>
              <span>{url.clicks}</span>
            </div>
            {url.lastAccessed && (
              <div className="stat-item">
                <span className="stat-label">Last accessed:</span>
                <span>{new Date(url.lastAccessed).toLocaleString()}</span>
              </div>
            )}
          </div>
        )}
      </div>
      
      <div className="url-actions">
        <button 
          className="copy-btn"
          onClick={() => onCopy(shortUrl)}
        >
          Copy
        </button>
        <button 
          className="stats-btn"
          onClick={() => setShowStats(!showStats)}
        >
          {showStats ? 'Hide Stats' : 'Stats'}
        </button>
        {!isExpired && (
          <button 
            onClick={() => onRedirect(url.shortCode)}
          >
            Visit
          </button>
        )}
        <button 
          className="delete-btn"
          onClick={() => onDelete(url.shortCode)}
        >
          Delete
        </button>
      </div>
    </div>
  );
};

export const handleInitialRedirection = () => {
  const path = window.location.pathname.substring(1);
  if (path && path !== '') {
    const savedUrls = JSON.parse(localStorage.getItem('shortenedUrls') || '[]');
    const urlEntry = savedUrls.find(url => url.shortCode === path);
    
    if (urlEntry) {
      const updatedUrls = savedUrls.map(url => 
        url.shortCode === path 
          ? { ...url, clicks: url.clicks + 1, lastAccessed: new Date().toISOString() }
          : url
      );
      
      localStorage.setItem('shortenedUrls', JSON.stringify(updatedUrls));
      
      window.location.href = urlEntry.longUrl;
      return true;
    }
  }
  return false;
};

export default URLShortener;