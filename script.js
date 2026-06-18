// ==========================================
// STAGE 2: Campus Notifications (FIXED VERSION)
// ==========================================

let allNotifications = [];
let currentFilter = 'all';
let viewedNotifications = new Set();

const priorityOrder = {
    'Placement': 1,
    'Result': 2,
    'Event': 3
};

// UPDATED: Try multiple API endpoints
const API_URLS = [
    'http://4.224.186.213/evaluation-service/notifications',
    'https://4.224.186.213/evaluation-service/notifications'
];

// ==========================================
// LOGGING MIDDLEWARE
// ==========================================

class Logger {
    constructor() {
        this.logs = [];
        this.maxLogs = 100;
    }

    log(message, type = 'info') {
        const timestamp = new Date().toLocaleTimeString('en-IN');
        const logEntry = {
            timestamp,
            message,
            type
        };
        
        this.logs.unshift(logEntry);
        
        if (this.logs.length > this.maxLogs) {
            this.logs.pop();
        }
        
        this.displayLogs();
        console.log(`[${timestamp}] [${type.toUpperCase()}] ${message}`);
    }

    info(message) {
        this.log(message, 'info');
    }

    success(message) {
        this.log(message, 'success');
    }

    error(message) {
        this.log(message, 'error');
    }

    warning(message) {
        this.log(message, 'warning');
    }

    displayLogs() {
        const loggerContainer = document.getElementById('logger');
        
        if (!loggerContainer) return;
        
        if (this.logs.length === 0) {
            loggerContainer.innerHTML = '<div class="log-entry info">No logs yet...</div>';
            return;
        }
        
        loggerContainer.innerHTML = this.logs.map(log => `
            <div class="log-entry ${log.type}">
                <span class="log-timestamp">[${log.timestamp}]</span>
                <span class="log-message">${log.message}</span>
            </div>
        `).join('');
    }
}

const logger = new Logger();

// ==========================================
// LOCAL STORAGE
// ==========================================

function loadViewedNotifications() {
    try {
        const stored = localStorage.getItem('viewedNotifications');
        if (stored) {
            viewedNotifications = new Set(JSON.parse(stored));
            logger.info(`Loaded ${viewedNotifications.size} viewed notifications from storage`);
        }
    } catch (error) {
        logger.error('Failed to load viewed notifications from storage');
    }
}

function saveViewedNotifications() {
    try {
        localStorage.setItem('viewedNotifications', JSON.stringify([...viewedNotifications]));
        logger.success('Saved viewed notifications to storage');
    } catch (error) {
        logger.error('Failed to save viewed notifications to storage');
    }
}

// ==========================================
// FETCH NOTIFICATIONS (FIXED WITH FALLBACK)
// ==========================================

async function fetchNotifications() {
    logger.info('Starting to fetch notifications from API...');
    
    // Try each API URL
    for (let i = 0; i < API_URLS.length; i++) {
        const apiUrl = API_URLS[i];
        logger.info(`Trying API endpoint ${i + 1}/${API_URLS.length}: ${apiUrl}`);
        
        try {
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                },
                mode: 'cors'
            });
            
            logger.info(`Response status: ${response.status} ${response.statusText}`);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            logger.success(`Successfully fetched data from API`);
            logger.info(`Received ${data.notifications?.length || 0} notifications`);
            
            allNotifications = data.notifications || [];
            
            if (allNotifications.length === 0) {
                logger.warning('API returned empty notifications array');
                useMockData(); // Use mock data if API returns empty
                return;
            }
            
            // Sort by priority
            allNotifications.sort((a, b) => {
                const priorityDiff = priorityOrder[a.Type] - priorityOrder[b.Type];
                if (priorityDiff === 0) {
                    return new Date(b.TimeStamp) - new Date(a.TimeStamp);
                }
                return priorityDiff;
            });
            
            logger.success('Notifications sorted by priority');
            
            updateStats();
            displayNotifications();
            return; // Success, exit function
            
        } catch (error) {
            logger.error(`Failed with endpoint ${i + 1}: ${error.message}`);
            
            // If this was the last URL, use mock data
            if (i === API_URLS.length - 1) {
                logger.warning('All API endpoints failed. Using mock data for demonstration.');
                useMockData();
            }
        }
    }
}

// ==========================================
// MOCK DATA (Fallback if API fails)
// ==========================================

function useMockData() {
    logger.info('Loading mock data for demonstration...');
    
    allNotifications = [
        {
            ID: "mock-placement-1",
            Type: "Placement",
            Message: "Google is hiring! Apply now for Software Engineer positions.",
            TimeStamp: "2026-06-18T10:30:00"
        },
        {
            ID: "mock-placement-2",
            Type: "Placement",
            Message: "Microsoft campus drive scheduled for next week.",
            TimeStamp: "2026-06-18T09:15:00"
        },
        {
            ID: "mock-result-1",
            Type: "Result",
            Message: "Semester 6 results have been declared. Check your portal.",
            TimeStamp: "2026-06-18T08:00:00"
        },
        {
            ID: "mock-result-2",
            Type: "Result",
            Message: "Mid-term exam results are now available.",
            TimeStamp: "2026-06-17T16:45:00"
        },
        {
            ID: "mock-event-1",
            Type: "Event",
            Message: "Tech Fest 2026 registrations are now open!",
            TimeStamp: "2026-06-18T07:30:00"
        },
        {
            ID: "mock-event-2",
            Type: "Event",
            Message: "Guest lecture on AI/ML by industry expert tomorrow.",
            TimeStamp: "2026-06-17T14:20:00"
        },
        {
            ID: "mock-event-3",
            Type: "Event",
            Message: "Sports day scheduled for this Saturday.",
            TimeStamp: "2026-06-16T11:00:00"
        }
    ];
    
    // Sort by priority
    allNotifications.sort((a, b) => {
        const priorityDiff = priorityOrder[a.Type] - priorityOrder[b.Type];
        if (priorityDiff === 0) {
            return new Date(b.TimeStamp) - new Date(a.TimeStamp);
        }
        return priorityDiff;
    });
    
    logger.success(`Loaded ${allNotifications.length} mock notifications`);
    
    updateStats();
    displayNotifications();
}

// ==========================================
// DISPLAY NOTIFICATIONS
// ==========================================

function displayNotifications() {
    logger.info(`Applying filter: ${currentFilter}`);
    
    let filteredNotifications = allNotifications;
    
    if (currentFilter === 'new') {
        filteredNotifications = allNotifications.filter(notif => 
            !viewedNotifications.has(notif.ID)
        );
        logger.info(`Filtered to ${filteredNotifications.length} new notifications`);
    } else if (currentFilter !== 'all') {
        filteredNotifications = allNotifications.filter(notif => 
            notif.Type === currentFilter
        );
        logger.info(`Filtered to ${filteredNotifications.length} ${currentFilter} notifications`);
    }
    
    const priorityNotifications = filteredNotifications.filter(notif => 
        notif.Type === 'Placement'
    );
    
    displayNotificationList('priority-notifications', priorityNotifications);
    displayNotificationList('all-notifications', filteredNotifications);
}

function displayNotificationList(containerId, notifications) {
    const container = document.getElementById(containerId);
    
    if (!container) {
        logger.error(`Container ${containerId} not found`);
        return;
    }
    
    if (notifications.length === 0) {
        container.innerHTML = '<div class="no-notifications">No notifications to display.</div>';
        return;
    }
    
    container.innerHTML = notifications.map(notif => {
        const isNew = !viewedNotifications.has(notif.ID);
        const isViewed = viewedNotifications.has(notif.ID);
        
        return `
            <div class="notification ${notif.Type} ${isNew ? 'new' : ''} ${isViewed ? 'viewed' : ''}" 
                 onclick="markAsViewed('${notif.ID}')">
                <div class="notification-header">
                    <span class="notification-type">${notif.Type}</span>
                    <span class="notification-id">ID: ${notif.ID}</span>
                </div>
                <div class="notification-message">${notif.Message}</div>
                <div class="notification-time">${formatTimestamp(notif.TimeStamp)}</div>
            </div>
        `;
    }).join('');
}

function formatTimestamp(timestamp) {
    try {
        const date = new Date(timestamp);
        const options = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        };
        return date.toLocaleString('en-IN', options);
    } catch (error) {
        return timestamp;
    }
}

// ==========================================
// MARK AS VIEWED
// ==========================================

function markAsViewed(notificationId) {
    if (!viewedNotifications.has(notificationId)) {
        viewedNotifications.add(notificationId);
        saveViewedNotifications();
        logger.success(`Marked notification ${notificationId} as viewed`);
        updateStats();
        displayNotifications();
    }
}

function markAllAsViewed() {
    const previousCount = viewedNotifications.size;
    
    allNotifications.forEach(notif => {
        viewedNotifications.add(notif.ID);
    });
    
    const newCount = viewedNotifications.size - previousCount;
    
    saveViewedNotifications();
    logger.success(`Marked ${newCount} new notifications as viewed`);
    updateStats();
    displayNotifications();
}

// ==========================================
// ACTION BUTTONS
// ==========================================

function clearViewedHistory() {
    const count = viewedNotifications.size;
    viewedNotifications.clear();
    saveViewedNotifications();
    logger.warning(`Cleared ${count} viewed notifications from history`);
    updateStats();
    displayNotifications();
}

function refreshNotifications() {
    logger.info('Refreshing notifications...');
    fetchNotifications();
}

// ==========================================
// STATISTICS
// ==========================================

function updateStats() {
    const totalCount = allNotifications.length;
    const viewedCount = [...viewedNotifications].filter(id => 
        allNotifications.some(notif => notif.ID === id)
    ).length;
    const newCount = allNotifications.filter(notif => 
        !viewedNotifications.has(notif.ID)
    ).length;
    
    document.getElementById('total-count').textContent = `Total: ${totalCount}`;
    document.getElementById('new-count').textContent = `New: ${newCount}`;
    document.getElementById('viewed-count').textContent = `Viewed: ${viewedCount}`;
    
    logger.info(`Stats updated - Total: ${totalCount}, New: ${newCount}, Viewed: ${viewedCount}`);
}

// ==========================================
// FILTER NOTIFICATIONS
// ==========================================

function filterNotifications(type) {
    currentFilter = type;
    logger.info(`Filter changed to: ${type}`);
    
    const buttons = document.querySelectorAll('.filter-btn');
    buttons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    displayNotifications();
}

// ==========================================
// ERROR HANDLING
// ==========================================

function showError(message) {
    ['priority-notifications', 'all-notifications'].forEach(id => {
        const container = document.getElementById(id);
        if (container) {
            container.innerHTML = `<div class="error">${message}</div>`;
        }
    });
}

// ==========================================
// INITIALIZATION
// ==========================================

function init() {
    logger.info('=== Campus Notifications App Started (Stage 2) ===');
    logger.info('Initializing application...');
    
    loadViewedNotifications();
    fetchNotifications();
    
    logger.success('Application initialized successfully');
}

// Start when page loads
window.addEventListener('DOMContentLoaded', init);

// Global error handlers
window.addEventListener('error', (event) => {
    logger.error(`Global error: ${event.message}`);
});

window.addEventListener('unhandledrejection', (event) => {
    logger.error(`Unhandled promise rejection: ${event.reason}`);
});