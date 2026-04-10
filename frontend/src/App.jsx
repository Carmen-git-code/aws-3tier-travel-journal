import React, { useState, useEffect } from 'react';
import {
  Map, Calendar, MapPin, Camera, ChevronLeft,
  PlusCircle, User, Globe, Settings, LogOut
} from 'lucide-react';

// We keep the mock user since we haven't built a login system yet!
const mockUser = {
  username: "cloud_traveler",
  email: "traveler@example.com"
};

// 🔴 IMPORTANT: Paste your actual ALB DNS Name here! 
// Keep the http:// prefix, but do NOT add :8080 to the end.
const ALB_BASE_URL = 'http://travel-journal-alb-629535112.us-west-2.elb.amazonaws.com';

export default function App() {
  // --- 1. DYNAMIC STATE ---
  // We initialize trips as an empty array until the backend sends the data
  const [trips, setTrips] = useState([]);
  const [currentView, setCurrentView] = useState('dashboard');
  const [activeTrip, setActiveTrip] = useState(null);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  // --- 2. FETCH DATA ON LOAD ---
  useEffect(() => {
    if (ALB_BASE_URL.includes('<YOUR-ALB-DNS-NAME>')) {
      console.warn("ALB DNS Name not set yet. Skipping fetch.");
      return;
    }

    fetch(`${ALB_BASE_URL}/api/users/1/trips`)
      .then(response => {
        if (!response.ok) throw new Error("Network response was not ok");
        return response.json();
      })
      .then(data => setTrips(data))
      .catch(error => {
        console.error("Error fetching trips from AWS backend:", error);
        // Fallback to empty if the backend isn't running yet
        setTrips([]);
      });
  }, []);

  // --- 3. HANDLE CREATING A NEW TRIP ---
  const handleCreateTrip = async () => {
    if (ALB_BASE_URL.includes('<YOUR-ALB-DNS-NAME>')) {
      alert("Please add your actual Load Balancer URL to ALB_BASE_URL at the top of the code.");
      return;
    }

    // In a full app, this data would come from a form the user fills out
    const newTripData = {
      user_id: 1,
      title: "Exploring Tokyo",
      destination_country: "Japan",
      start_date: "2026-10-01",
      end_date: "2026-10-14"
    };

    try {
      const response = await fetch(`${ALB_BASE_URL}/api/trips`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTripData)
      });

      if (response.ok) {
        alert("Trip successfully saved to the AWS RDS Database!");
        // Force a page reload to fetch the newly updated list of trips from the backend
        window.location.reload();
      } else {
        alert("Failed to save trip. Check your backend console logs.");
      }
    } catch (error) {
      console.error("Failed to create trip:", error);
      alert("Could not connect to the backend API.");
    }
  };

  const handleTripClick = (trip) => {
    setActiveTrip(trip);
    setCurrentView('tripDetails');
  };

  const handleBackClick = () => {
    setActiveTrip(null);
    setCurrentView('dashboard');
  };

  return (
    <div className="min-h-screen bg-[#E5E5E3] font-sans text-[#2E4D46]">
      {/* Navigation Bar */}
      <nav className="bg-[#2E4D46] shadow-md sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center cursor-pointer" onClick={handleBackClick}>
              <Globe className="h-8 w-8 text-[#FEA10E] mr-2" />
              <span className="font-bold text-xl tracking-tight text-[#E5E5E3]">Cloud Journal</span>
            </div>

            {/* Profile Dropdown Container */}
            <div className="relative flex items-center">
              <button
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center space-x-4 focus:outline-none group"
              >
                <span className="text-sm font-medium text-[#E5E5E3] hidden sm:block opacity-90 group-hover:opacity-100 transition-opacity">
                  Welcome, {mockUser.username}
                </span>
                <div className="h-10 w-10 rounded-full bg-[#FF7095] flex items-center justify-center text-white shadow-inner group-hover:bg-[#FF7095]/90 transition-colors">
                  <User className="h-5 w-5" />
                </div>
              </button>

              {/* Dropdown Menu */}
              {isProfileMenuOpen && (
                <div className="absolute right-0 top-14 mt-2 w-48 bg-white rounded-xl shadow-lg py-2 border border-[#E5E5E3] z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  <button
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="w-full text-left px-4 py-2.5 text-sm text-[#2E4D46] hover:bg-[#E5E5E3]/50 flex items-center font-semibold transition-colors"
                  >
                    <Settings className="h-4 w-4 mr-3 text-[#2E4D46]/70" />
                    Settings
                  </button>
                  <div className="h-px bg-[#E5E5E3]/50 my-1"></div>
                  <button
                    onClick={() => setIsProfileMenuOpen(false)}
                    className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center font-semibold transition-colors"
                  >
                    <LogOut className="h-4 w-4 mr-3 text-red-500" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* VIEW: DASHBOARD */}
        {currentView === 'dashboard' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            {/* Header section */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-4xl font-extrabold text-[#2E4D46] tracking-tight">My Trips</h1>
                <p className="text-[#2E4D46]/70 mt-1 font-medium">Documenting your journey around the world.</p>
              </div>
              {/* --- 4. BUTTON WIRED TO FUNCTION --- */}
              <button
                onClick={handleCreateTrip}
                className="flex items-center justify-center space-x-2 bg-[#FF7095] hover:bg-[#FF7095]/90 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5"
              >
                <PlusCircle className="h-5 w-5" />
                <span>New Trip</span>
              </button>
            </div>

            {/* Trip Cards Grid */}
            {trips.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <p className="text-[#2E4D46]/60 text-lg">No trips found, or waiting for backend connection...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {trips.map((trip) => (
                  <div
                    key={trip.id}
                    onClick={() => handleTripClick(trip)}
                    className="bg-white rounded-2xl shadow-sm border-none overflow-hidden hover:shadow-xl hover:ring-2 hover:ring-[#FEA10E] hover:ring-offset-2 hover:ring-offset-[#E5E5E3] transition-all duration-300 cursor-pointer group"
                  >
                    <div className="h-52 overflow-hidden relative">
                      <img
                        src={trip.coverPhoto}
                        alt={trip.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-[#2E4D46]/90 via-[#2E4D46]/40 to-transparent"></div>
                      <h2 className="absolute bottom-5 left-5 text-white font-bold text-2xl drop-shadow-sm">{trip.title}</h2>
                    </div>
                    <div className="p-6">
                      <div className="flex items-center text-[#2E4D46]/80 mb-3">
                        <MapPin className="h-5 w-5 mr-2 text-[#FF7095]" />
                        <span className="text-base font-semibold">{trip.destination}</span>
                      </div>
                      <div className="flex items-center text-[#2E4D46]/60 text-sm font-medium">
                        <Calendar className="h-4 w-4 mr-2" />
                        <span>{trip.startDate} to {trip.endDate}</span>
                      </div>
                      <div className="mt-5 pt-5 border-t border-[#E5E5E3] flex justify-between items-center text-sm">
                        <span className="text-[#2E4D46]/60 font-medium">{trip.entries ? trip.entries.length : 0} Entries</span>
                        <span className="text-[#FEA10E] font-bold group-hover:text-[#FEA10E]/80 flex items-center">
                          View details <span className="ml-1 group-hover:translate-x-1 transition-transform">&rarr;</span>
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW: TRIP DETAILS */}
        {currentView === 'tripDetails' && activeTrip && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Back Button */}
            <button
              onClick={handleBackClick}
              className="flex items-center text-[#2E4D46]/70 hover:text-[#FF7095] transition-colors font-bold mb-4"
            >
              <ChevronLeft className="h-5 w-5 mr-1" />
              Back to Trips
            </button>

            {/* Trip Header Banner */}
            <div className="relative h-64 sm:h-80 rounded-3xl overflow-hidden shadow-lg border-4 border-white">
              <img
                src={activeTrip.coverPhoto}
                alt={activeTrip.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-[#2E4D46]/40 mix-blend-multiply"></div>
              <div className="absolute inset-0 bg-linear-to-t from-[#2E4D46]/90 to-transparent"></div>
              <div className="absolute bottom-0 left-0 p-6 sm:p-10 w-full text-white">
                <div className="flex items-center space-x-2 text-[#FEA10E] mb-3 font-bold tracking-wide uppercase text-sm">
                  <MapPin className="h-5 w-5" />
                  <span>{activeTrip.destination}</span>
                </div>
                <h1 className="text-4xl sm:text-6xl font-extrabold mb-3 drop-shadow-md">{activeTrip.title}</h1>
                <div className="flex items-center space-x-2 text-[#E5E5E3] font-medium">
                  <Calendar className="h-5 w-5" />
                  <span>{activeTrip.startDate} to {activeTrip.endDate}</span>
                </div>
              </div>
            </div>

            {/* Entries Section */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-12 mb-8">
              <h2 className="text-3xl font-extrabold text-[#2E4D46]">Journal Entries</h2>
              <button className="mt-4 sm:mt-0 flex items-center space-x-2 bg-[#FEA10E] hover:bg-[#FEA10E]/90 text-[#2E4D46] px-5 py-2.5 rounded-xl font-bold transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5">
                <Camera className="h-5 w-5" />
                <span>Add Entry</span>
              </button>
            </div>

            {!activeTrip.entries || activeTrip.entries.length === 0 ? (
              <div className="bg-white rounded-2xl border-2 border-dashed border-[#2E4D46]/20 p-16 text-center shadow-sm">
                <Map className="h-16 w-16 text-[#2E4D46]/20 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-[#2E4D46] mb-2">No entries yet</h3>
                <p className="text-[#2E4D46]/60">Start documenting your adventures in {activeTrip.destination}!</p>
              </div>
            ) : (
              <div className="space-y-8 relative before:absolute before:inset-0 before:ml-6 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-1 before:bg-linear-to-b before:from-[#E5E5E3] before:via-[#FF7095]/40 before:to-[#E5E5E3]">
                {activeTrip.entries.map((entry, index) => (
                  <div key={entry.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">

                    {/* Timeline Dot */}
                    <div className="flex items-center justify-center w-12 h-12 rounded-full border-4 border-[#E5E5E3] bg-[#FF7095] text-white shadow-md shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                      <MapPin className="h-5 w-5" />
                    </div>

                    {/* Entry Card */}
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-3rem)] bg-white p-6 rounded-2xl border-none shadow-sm hover:shadow-lg transition-all duration-300">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-extrabold text-xl text-[#2E4D46]">{entry.location}</h3>
                        <time className="text-xs font-bold text-[#2E4D46] bg-[#FEA10E] px-3 py-1.5 rounded-lg shadow-sm">
                          {entry.date}
                        </time>
                      </div>
                      <p className="text-[#2E4D46]/80 text-base leading-relaxed mb-5 font-medium">
                        {entry.text}
                      </p>
                      {entry.photo && (
                        <div className="rounded-xl overflow-hidden h-56 border-2 border-[#E5E5E3]">
                          <img src={entry.photo} alt={entry.location} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}