
import React from 'react';
import {
  ArrowRight,
  Building2,
  KeyRound,
  ShieldCheck,
  MapPin
} from 'lucide-react';
import './HomeSections.css';

const locations = [
  {
    name: 'Pune',
    subtitle: 'A vibrant city for modern living',
    image: 'https://images.unsplash.com/photo-1595658658481-d53d3f999875?w=900'
  },
  {
    name: 'Mumbai',
    subtitle: 'Discover homes in the city of dreams',
    image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=900'
  },
  {
    name: 'Bengaluru',
    subtitle: 'Find your space in the garden city',
    image: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=900'
  },
  {
    name: 'Hyderabad',
    subtitle: 'Explore a city of opportunity',
    image: 'https://images.unsplash.com/photo-1606293926075-69a00dbfde81?w=900'
  },
  {
    name: 'Delhi NCR',
    subtitle: 'Explore homes across the capital region',
    image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=900'
  }
];

function HomeSections({ onSelectLocation, onListProperty }) {
  return (
    <>
      {/* POPULAR LOCATIONS */}
      <section className="popular-locations">
        <div className="container">
          <div className="editorial-heading">
            <div>
              <span className="section-tag">FIND YOUR PLACE</span>
              <h2>Explore India's Finest Cities</h2>
              <p>
                Discover properties in destinations where
                life, opportunity and comfort come together.
              </p>
            </div>
          </div>

          <div className="location-grid">
            {locations.map((location) => (
              <button
                type="button"
                className="location-card"
                key={location.name}
                onClick={() => onSelectLocation(location.name)}
              >
                <img src={location.image} alt={location.name} />

                <span className="location-overlay" />

                <span className="location-content">
                  <span className="location-pin">
                    <MapPin size={15} />
                    Explore destination
                  </span>

                  <strong>{location.name}</strong>
                  <small>{location.subtitle}</small>

                  <span className="location-arrow">
                    <ArrowRight size={19} />
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* LIST YOUR PROPERTY CTA */}
      <section className="list-property-section">
        <div className="container">
          <div className="list-property-content">
            <div>
              <span className="section-tag">YOUR PROPERTY, YOUR WAY</span>

              <h2>
                Have a Property to List?
                <br />
                <span>Let the Right People Find It.</span>
              </h2>

              <p>
                Share your property with the Angan community.
                Connect directly with interested customers
                and manage your enquiries in one place.
              </p>

              <button
                type="button"
                className="list-property-btn"
                onClick={onListProperty}
              >
                List Your Property
                <ArrowRight size={18} />
              </button>
            </div>

            <div className="list-property-decoration">
              <Building2 size={105} strokeWidth={0.8} />
              <span>ANGAN</span>
              <small>Find your space. Build your future.</small>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT ANGAN */}
      <section className="about-angan-section" id="about">
        <div className="container">
          <div className="about-angan-heading">
            <span className="section-tag">THE ANGAN EXPERIENCE</span>

            <h2>
              A Better Way to
              <br />
              <em>Find Your Place.</em>
            </h2>

            <p>
              A property marketplace built around people,
              possibilities and meaningful connections.
            </p>
          </div>

          <div className="about-angan-grid">
            <article className="about-angan-card">
              <span className="about-icon">
                <Building2 size={25} />
              </span>

              <span className="about-number">01</span>
              <h3>Discover Properties</h3>

              <p>
                Explore homes, apartments, villas, plots
                and commercial spaces for sale and rent.
              </p>
            </article>

            <article className="about-angan-card">
              <span className="about-icon">
                <KeyRound size={25} />
              </span>

              <span className="about-number">02</span>
              <h3>Connect Directly</h3>

              <p>
                Send enquiries, communicate with other
                customers and discuss properties directly.
              </p>
            </article>

            <article className="about-angan-card">
              <span className="about-icon">
                <ShieldCheck size={25} />
              </span>

              <span className="about-number">03</span>
              <h3>Stay in Control</h3>

              <p>
                List your properties, manage enquiries
                and keep track of your activity from
                your personal dashboard.
              </p>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}

export default HomeSections;
