// Create map
const map = L.map('map').setView([39.5, -98.35], 4);

// Basemap
L.tileLayer(
    'https://api.maptiler.com/maps/aquarelle-v4/{z}/{x}/{y}.png?key=vRP9XlLHZto21RN6AbaK',
    {
        tileSize: 512,
        zoomOffset: -1,
        minZoom: 0,
        maxZoom: 20,
        attribution: '&copy; <a href="https://www.maptiler.com/">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }
).addTo(map);

// Audio (Double-check that your filename matches: 'I ve' vs 'I\'ve')
const song = new Audio('audio/Johnny_Cash-I ve_Been_Everywhere.mp3');

let markers = [];
let routeCoords = [];
let activeMarker = null;
let currentIndex = -1;

// Helper to format seconds into M:SS
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' + secs : secs}`;
}

// Helper to build popup HTML with all data fields
function createPopupContent(place, index) {
    return `
        <div class="place-popup">
            <h3>#${index + 1}: ${place.name}</h3>
            <p><strong>Coordinates:</strong> ${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}</p>
            <p><strong>Elevation:</strong> ${place.elevation}</p>
            <p><strong>1960 Population:</strong> ${place.pop1960.toLocaleString()}</p>
            <p><strong>2026 Population:</strong> ${place.pop2026.toLocaleString()}</p>
            <p><strong>Song Timestamp:</strong> ${formatTime(place.time)} (${place.time}s)</p>
        </div>
    `;
}

// Add all markers and build route
places.forEach((place, index) => {
    const marker = L.marker([place.lat, place.lng])
        .addTo(map)
        .bindPopup(createPopupContent(place, index));

    markers.push(marker);
    routeCoords.push([place.lat, place.lng]);
});

// Draw route
const route = L.polyline(routeCoords, {
    color: "blue",
    weight: 3
}).addTo(map);

// Fit map to route
map.fitBounds(route.getBounds());

// Highlight location and open its popup
function showLocation(index) {
    if (index === currentIndex) return; // Avoid re-triggering flyTo on every tick
    currentIndex = index;

    if (activeMarker) {
        map.removeLayer(activeMarker);
        activeMarker = null;
    }

    // If scrubbed before the first lyric timestamp
    if (index < 0) {
        map.closePopup();
        map.fitBounds(route.getBounds());
        document.getElementById("placeName").textContent = "Waiting...";
        document.getElementById("placeNumber").textContent = `Place 0 of ${places.length}`;
        return;
    }

    const place = places[index];
    if (!place) return;

    activeMarker = L.circleMarker(
        [place.lat, place.lng],
        {
            radius: 12,
            color: "red",
            fillColor: "yellow",
            fillOpacity: 1
        }
    ).addTo(map);

    map.flyTo([place.lat, place.lng], 6, { duration: 0.6 });
    markers[index].openPopup();

    document.getElementById("placeName").textContent = place.name;
    document.getElementById("placeNumber").textContent = `Place ${index + 1} of ${places.length}`;
}

// Find which place corresponds to a given timestamp
function syncLocationToTime(currentTime) {
    let matchedIndex = -1;
    for (let i = 0; i < places.length; i++) {
        if (currentTime >= places[i].time) {
            matchedIndex = i;
        } else {
            break;
        }
    }
    showLocation(matchedIndex);
}

// Controls & Slider
const seekBar = document.getElementById("seekBar");
const timeDisplay = document.getElementById("timeDisplay");
let isDraggingSlider = false;

song.addEventListener("loadedmetadata", () => {
    seekBar.max = song.duration;
    seekBar.step = 0.1;
});

// Update slider and map as song plays
song.addEventListener("timeupdate", () => {
    if (!isDraggingSlider) {
        seekBar.value = song.currentTime;
    }
    timeDisplay.textContent = formatTime(song.currentTime);
    syncLocationToTime(song.currentTime);
});

// Scrubbing through the song with the slider
seekBar.addEventListener("mousedown", () => { isDraggingSlider = true; });
seekBar.addEventListener("touchstart", () => { isDraggingSlider = true; });

seekBar.addEventListener("input", () => {
    const targetTime = parseFloat(seekBar.value);
    timeDisplay.textContent = formatTime(targetTime);
    song.currentTime = targetTime;
    syncLocationToTime(targetTime);
});

seekBar.addEventListener("change", () => {
    isDraggingSlider = false;
    const targetTime = parseFloat(seekBar.value);
    song.currentTime = targetTime;
    syncLocationToTime(targetTime);
});

// Play, Pause, Reset buttons
document.getElementById("playBtn").addEventListener("click", () => {
    song.play();
});

document.getElementById("pauseBtn").addEventListener("click", () => {
    song.pause();
});

document.getElementById("resetBtn").addEventListener("click", () => {
    song.pause();
    song.currentTime = 0;
    seekBar.value = 0;
    timeDisplay.textContent = "0:00";
    showLocation(-1);
});

// Distance helper (kept if you want to display segment/total mileage later)
function miles(lat1, lon1, lat2, lon2) {
    const R = 3959;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) ** 2;

    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

song.addEventListener("error", () => {
    console.log("Audio file not found");
});