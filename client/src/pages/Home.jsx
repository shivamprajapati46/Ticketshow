import React from "react";
import HeroSection from "./../components/HeroSection";
import FeaturedSection from "./../components/FeaturedSection";
import ForYouSection from "./../components/ForYouSection";
import TrailersSection from "./../components/TrailersSection";
import ExperienceSection from "./../components/ExperienceSection";

const Home = () => {
  return (
    <div>
      <HeroSection />
      <FeaturedSection />
      <ForYouSection />
      <TrailersSection />
      <ExperienceSection />
    </div>
  );
};

export default Home;
