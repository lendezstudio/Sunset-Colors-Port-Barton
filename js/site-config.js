/* ==========================================================
   SUNSET COLORS: CONTACT DETAILS, ROOMS AND LINKS
   Change them here and every page follows.
   (The same details are also written in the HTML, so guests
   without JavaScript still see them. Update both.)
   ========================================================== */
window.SITE = {
  name: "Sunset Colors",
  whatsapp: "639683003651",              // digits only, with country code
  // Full WhatsApp address. The short wa.me address is blocked by some internet providers.
  whatsappLink: "https://api.whatsapp.com/send?phone=",
  whatsappLabel: "+63 968 300 3651",
  email: "sunsetcolors2022@gmail.com",
  facebook: "https://www.facebook.com/SunsetColorsPortBarton/",
  bookingcom: "https://www.booking.com/hotel/ph/sunset-colors.html",
  directions: "https://www.google.com/maps/dir/?api=1&destination=Sunset%20Colors%20Frontbeach%20cottages%20and%20Resto&destination_place_id=ChIJbY615vjatTMR2r96blUmbh4",
  mapEmbed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d31000!2d119.18!3d10.436!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x33b5daf8e6b58e6d%3A0x1e6e26556e7abfda!2sSunset%20Colors%20Frontbeach%20cottages%20and%20Resto!5e0!3m2!1sen!2sph!4v1700000000000!5m2!1sen!2sph",
  // The rates below are for stays between these dates. Other dates show "Please tell me the rate".
  rateFrom: "2026-11-01", rateUntil: "2027-06-01",
  rooms: {
    // rate: Philippine pesos per room, per night
    beach:    { name: "Beachfront Bungalow", maxGuests: 2, rate: 5500 },
    quad:     { name: "Quadruple Room with Sea View", maxGuests: 4, rate: 6000 },
    superior: { name: "Superior Bungalow with Sea View", maxGuests: 4, rate: 7500 },
    several: { name: "More than one stay", maxGuests: null },
    unsure:  { name: "Not sure yet", maxGuests: null }
  }
};
