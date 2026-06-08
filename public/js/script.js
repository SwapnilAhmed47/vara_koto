const socket = io()
let destinationLat = null;
let destinationLng = null;
let userLat = 0;
let userLong = 0;
let totalDistance = null;
const pricePerKm = 15;
// finding the coordinates and sending to socket io
if (navigator.geolocation) {
    navigator.geolocation.watchPosition((position) => {
        userLat = position.coords.latitude
        userLong = position.coords.longitude
        console.log(userLat, userLong)
        console.log(destinationLat, destinationLng)
        const { latitude, longitude } = position.coords;
        socket.emit("send-location", { latitude, longitude })
        if (destinationLat && destinationLng) {
            drawRoute(userLat, userLong, destinationLat, destinationLng);
        }

        if (destinationLat !== null && destinationLng !== null) {

            const distance = getDistance(
                userLat,
                userLong,
                destinationLat,
                destinationLng
            );
            const totalFee = distance * pricePerKm;

            console.log("Distance:", distance.toFixed(2), "km");

            // view
            distanceBox.innerHTML = `
    Distance: ${distance.toFixed(2)} km <br>
    Total Fee: ৳${totalFee.toFixed(2)}
`;




            drawRoute(userLat, userLong, destinationLat, destinationLng);
        }
    },
        (error) => {
            console.error(error)
        },
        {
            enableHighAccuracy: true,
            timeout: 3000,
            maximumAge: 0
        }
    );
}

const map = L.map("map").setView([0, 0], 10);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: "OpenStreetMap"
}).addTo(map);

const markers = {}

socket.on("receive-location", (data) => {
    const { id, latitude, longitude } = data
    map.setView([latitude, longitude], 16)
    if (markers[id]) {
        markers[id].setLatLng([latitude, longitude])

        // update popup content if marker already exists
        markers[id].setPopupContent(`Lat: ${latitude}<br>Lng: ${longitude}`);
    }
    else {
        const marker = L.marker([latitude, longitude]).addTo(map).bindPopup(`Lat: ${latitude}<br>Lng: ${longitude}`);

        markers[id] = marker

    }
})


socket.on("user-disconnected", (id) => {
    if (markers[id]) {
        map.removeLayer(markers[id])
        delete markers[id]
    }
})


const form = document.getElementById("coordsForm");

let destinationMarker = null;



form.addEventListener("submit", (e) => {
    e.preventDefault();

    const latitude = parseFloat(document.getElementById("lat").value);
    const longitude = parseFloat(document.getElementById("lng").value);

    if (isNaN(latitude) || isNaN(longitude)) {
        alert("Invalid coordinates");
        return;
    }

    destinationLat = latitude;
    destinationLng = longitude;

    // remove old destination marker
    if (destinationMarker) {
        map.removeLayer(destinationMarker);
    }

    // create new destination marker
    destinationMarker = L.marker([latitude, longitude])
        .addTo(map)
        .bindPopup(`Destination<br>Lat: ${latitude}<br>Lng: ${longitude}`)
        .openPopup();
  
    // optional: zoom to destination
    map.setView([latitude, longitude], 16);
}); 



// route line
let routeLine;

function drawRoute(userLat, userLng, destLat, destLng) {
    if (routeLine) {
        map.removeLayer(routeLine);
    }

    routeLine = L.polyline([
        [userLat, userLng],
        [destLat, destLng]
    ], { color: "red" }).addTo(map);
}

// distance calculator
function getDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth radius in km

    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // distance in km
}


const distanceBox = document.getElementById("distanceBox");
