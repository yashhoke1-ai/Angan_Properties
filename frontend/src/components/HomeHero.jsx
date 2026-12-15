
import { useEffect, useState } from 'react';
import {
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    BedDouble,
    MapPin,
    Search,
    SlidersHorizontal
} from 'lucide-react';

import './HomeHero.css';

const heroSlides = [
    {
        image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=2000&q=85',
        eyebrow: 'A BETTER WAY TO FIND HOME',
        title: 'Find a place',
        accent: 'to belong.',
        description: 'Discover thoughtfully chosen properties and find a space that feels like yours.',
        location: 'Beautiful contemporary residence'
    },
    {
        image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=2000&q=85',
        eyebrow: 'SPACES THAT INSPIRE',
        title: 'Live beautifully.',
        accent: 'Live Angan.',
        description: 'Explore distinctive homes, inviting spaces and opportunities worth discovering.',
        location: 'Modern architectural living'
    },
    {
        image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=2000&q=85',
        eyebrow: 'YOUR NEXT CHAPTER STARTS HERE',
        title: 'Make room',
        accent: 'for more.',
        description: 'From your first apartment to your forever home, discover possibilities with Angan.',
        location: 'Elegant contemporary interiors'
    },
    {
        image: 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=2000&q=85',
        eyebrow: 'DISCOVER YOUR KIND OF SPACE',
        title: 'A home for',
        accent: 'every story.',
        description: 'Browse properties for sale and rent, and connect directly with their customers.',
        location: 'Refined residential architecture'
    }
];

const propertyCategories = [
    { value: 'all', label: 'Any property' },
    { value: 'apartment', label: 'Apartment' },
    { value: 'house', label: 'House' },
    { value: 'villa', label: 'Villa' },
    { value: 'pg', label: 'PG' },
    { value: 'plot', label: 'Plot' },
    { value: 'room', label: 'Room' },
    { value: 'commercial', label: 'Commercial' }
];

function HomeHero({
    listingType,
    onListingTypeChange,
    searchLocation,
    setSearchLocation,
    onSearch,
    selectedPropertyType,
    setSelectedPropertyType,
    minBudget,
    setMinBudget,
    maxBudget,
    setMaxBudget,
    selectedBedrooms,
    setSelectedBedrooms
}) {
    const [activeSlide, setActiveSlide] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    useEffect(() => {
        if (isPaused) return;

        const interval = setInterval(() => {
            setActiveSlide(previous => (previous + 1) % heroSlides.length);
        }, 6000);

        return () => clearInterval(interval);
    }, [isPaused]);

    const changeSlide = (direction) => {
        setActiveSlide(previous =>
            (previous + direction + heroSlides.length) % heroSlides.length
        );
    };

    const currentSlide = heroSlides[activeSlide];

    return (
        <section className="home-hero">
            {/* BACKGROUND CAROUSEL */}
            <div
                className="hero-carousel"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
            >
                {heroSlides.map((slide, index) => (
                    <div
                        key={slide.image}
                        className={`hero-slide ${index === activeSlide ? 'active' : ''}`}
                        aria-hidden={index !== activeSlide}
                    >
                        <img
                            src={slide.image}
                            alt={slide.location}
                            fetchPriority={index === 0 ? 'high' : 'auto'}
                        />
                    </div>
                ))}

                <div className="hero-image-overlay" />
            </div>

            {/* HERO CONTENT */}
            <div className="container hero-inner">
                <div className="hero-copy" key={activeSlide}>
                    <span className="hero-eyebrow">
                        <span />
                        {currentSlide.eyebrow}
                    </span>

                    <h1>
                        {currentSlide.title}
                        <br />
                        <span>{currentSlide.accent}</span>
                    </h1>

                    <p>{currentSlide.description}</p>

                    <button
                        type="button"
                        className="hero-explore-link"
                        onClick={() => {
                            document.getElementById('properties')?.scrollIntoView({
                                behavior: 'smooth'
                            });
                        }}
                    >
                        Explore properties
                        <ArrowDown size={17} />
                    </button>
                </div>

                {/* CAROUSEL CONTROLS */}
                <div className="hero-carousel-controls">
                    <button
                        type="button"
                        aria-label="Previous slide"
                        onClick={() => changeSlide(-1)}
                    >
                        <ArrowLeft size={19} />
                    </button>

                    <div className="hero-slide-indicators">
                        {heroSlides.map((slide, index) => (
                            <button
                                key={slide.image}
                                type="button"
                                aria-label={`Show slide ${index + 1}`}
                                aria-current={activeSlide === index ? 'true' : undefined}
                                className={activeSlide === index ? 'active' : ''}
                                onClick={() => setActiveSlide(index)}
                            />
                        ))}
                    </div>

                    <button
                        type="button"
                        aria-label="Next slide"
                        onClick={() => changeSlide(1)}
                    >
                        <ArrowRight size={19} />
                    </button>
                </div>

                <div className="hero-photo-caption">
                    {currentSlide.location}
                </div>

                {/* FLOATING PROPERTY SEARCH */}
                <form
                    className="hero-search-panel"
                    onSubmit={(event) => {
                        event.preventDefault();
                        onSearch();
                    }}
                >
                    <div className="hero-search-top">
                        <div>
                            <span className="search-panel-eyebrow">
                                START YOUR SEARCH
                            </span>
                            <h2>Find your place</h2>
                        </div>

                        <div className="search-listing-tabs">
                            <button
                                type="button"
                                className={listingType === 'sale' ? 'active' : ''}
                                onClick={() => onListingTypeChange('sale')}
                            >
                                Buy
                            </button>

                            <button
                                type="button"
                                className={listingType === 'rent' ? 'active' : ''}
                                onClick={() => onListingTypeChange('rent')}
                            >
                                Rent
                            </button>
                        </div>
                    </div>

                    <div className="hero-search-fields">
                        <label className="hero-search-field location-field">
                            <span>LOCATION</span>
                            <div>
                                <MapPin size={18} />
                                <input
                                    type="text"
                                    placeholder="City, neighbourhood or area"
                                    value={searchLocation}
                                    onChange={(event) => setSearchLocation(event.target.value)}
                                />
                            </div>
                        </label>

                        <label className="hero-search-field">
                            <span>PROPERTY TYPE</span>
                            <select
                                value={selectedPropertyType}
                                onChange={(event) => setSelectedPropertyType(event.target.value)}
                            >
                                {propertyCategories.map(category => (
                                    <option
                                        key={category.value}
                                        value={category.value}
                                    >
                                        {category.label}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="hero-search-field">
                            <span>MINIMUM BUDGET</span>
                            <input
                                type="number"
                                min="0"
                                placeholder="No minimum"
                                value={minBudget}
                                onChange={(event) => setMinBudget(event.target.value)}
                            />
                        </label>

                        <label className="hero-search-field">
                            <span>MAXIMUM BUDGET</span>
                            <input
                                type="number"
                                min="0"
                                placeholder="No maximum"
                                value={maxBudget}
                                onChange={(event) => setMaxBudget(event.target.value)}
                            />
                        </label>

                        <label className="hero-search-field bedroom-field">
                            <span>BEDROOMS</span>
                            <div>
                                <BedDouble size={17} />
                                <select
                                    value={selectedBedrooms}
                                    onChange={(event) => setSelectedBedrooms(event.target.value)}
                                    disabled={selectedPropertyType === 'plot'}
                                >
                                    <option value="all">Any</option>
                                    <option value="1">1 BHK</option>
                                    <option value="2">2 BHK</option>
                                    <option value="3">3 BHK</option>
                                    <option value="4">4 BHK</option>
                                    <option value="5+">5+ BHK</option>
                                </select>
                            </div>
                        </label>

                        <button
                            type="submit"
                            className="hero-search-submit"
                        >
                            <Search size={19} />
                            <span>Search</span>
                        </button>
                    </div>

                    <div className="hero-search-footer">
                        <span>
                            <SlidersHorizontal size={14} />
                            Refine your property search
                        </span>
                        <span>Discover your next address with Angan</span>
                    </div>
                </form>
            </div>
        </section>
    );
}

export default HomeHero;
