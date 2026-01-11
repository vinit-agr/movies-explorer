"use client";

import { useRef, useEffect, useState } from "react";
import Image from "next/image";
import { Star, ChevronLeft, ChevronRight } from "lucide-react";
import { cn, getImageUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface TimelineMovie {
  tmdbId: number;
  title: string;
  posterPath: string | null;
  releaseYear: number;
  voteAverage?: number;
}

interface FilmographyTimelineProps {
  movies: TimelineMovie[];
  seedMovieId: number;
  title: string;
  onMovieClick?: (movie: TimelineMovie) => void;
}

export function FilmographyTimeline({
  movies,
  seedMovieId,
  title,
  onMovieClick,
}: FilmographyTimelineProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const seedMovieRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Sort movies by release year
  const sortedMovies = [...movies].sort((a, b) => a.releaseYear - b.releaseYear);

  // Find the seed movie index
  const seedIndex = sortedMovies.findIndex((m) => m.tmdbId === seedMovieId);

  // Update scroll indicators
  const updateScrollIndicators = () => {
    const container = scrollContainerRef.current;
    if (!container) return;

    setCanScrollLeft(container.scrollLeft > 20);
    setCanScrollRight(
      container.scrollLeft < container.scrollWidth - container.clientWidth - 20
    );
  };

  // Scroll to center the seed movie on mount
  useEffect(() => {
    const container = scrollContainerRef.current;
    const seedElement = seedMovieRef.current;

    if (container && seedElement) {
      // Wait for layout to complete
      requestAnimationFrame(() => {
        const containerWidth = container.clientWidth;
        const seedOffsetLeft = seedElement.offsetLeft;
        const seedWidth = seedElement.offsetWidth;

        // Center the seed movie
        const scrollPosition = seedOffsetLeft - containerWidth / 2 + seedWidth / 2;
        container.scrollTo({
          left: scrollPosition,
          behavior: "smooth",
        });

        // Update indicators after scroll
        setTimeout(updateScrollIndicators, 300);
      });
    }
  }, [seedMovieId, movies]);

  // Handle horizontal scroll with mouse wheel and block vertical scroll
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      // Always prevent default to block vertical page scroll within timeline
      e.preventDefault();
      e.stopPropagation();

      // Convert vertical scroll to horizontal scroll
      const scrollAmount = e.deltaY !== 0 ? e.deltaY : e.deltaX;
      container.scrollBy({
        left: scrollAmount * 2,
        behavior: "auto",
      });
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    container.addEventListener("scroll", updateScrollIndicators);

    // Initial check
    updateScrollIndicators();

    return () => {
      container.removeEventListener("wheel", handleWheel);
      container.removeEventListener("scroll", updateScrollIndicators);
    };
  }, []);

  const scrollBy = (amount: number) => {
    scrollContainerRef.current?.scrollBy({
      left: amount,
      behavior: "smooth",
    });
  };

  if (sortedMovies.length === 0) return null;

  // Get year range for the timeline
  const minYear = sortedMovies[0]?.releaseYear || 0;
  const maxYear = sortedMovies[sortedMovies.length - 1]?.releaseYear || 0;

  return (
    <div className="relative py-6 overflow-hidden">
      {/* Title */}
      <div className="flex items-center justify-between mb-4 px-2">
        <h3 className="text-lg font-semibold">{title}</h3>
        <span className="text-sm text-muted-foreground">
          {sortedMovies.length} films • {minYear} - {maxYear}
        </span>
      </div>

      {/* Timeline container */}
      <div className="relative group">
        {/* Left scroll button */}
        <Button
          variant="secondary"
          size="icon"
          className={cn(
            "absolute left-2 top-1/2 -translate-y-1/2 z-20 h-10 w-10 rounded-full shadow-lg",
            "opacity-0 group-hover:opacity-100 transition-opacity duration-200",
            !canScrollLeft && "hidden"
          )}
          onClick={() => scrollBy(-400)}
        >
          <ChevronLeft className="h-6 w-6" />
        </Button>

        {/* Right scroll button */}
        <Button
          variant="secondary"
          size="icon"
          className={cn(
            "absolute right-2 top-1/2 -translate-y-1/2 z-20 h-10 w-10 rounded-full shadow-lg",
            "opacity-0 group-hover:opacity-100 transition-opacity duration-200",
            !canScrollRight && "hidden"
          )}
          onClick={() => scrollBy(400)}
        >
          <ChevronRight className="h-6 w-6" />
        </Button>

        {/* Gradient overlays */}
        <div
          className={cn(
            "absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none",
            !canScrollLeft && "opacity-0"
          )}
        />
        <div
          className={cn(
            "absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none",
            !canScrollRight && "opacity-0"
          )}
        />

        {/* Scrollable timeline */}
        <div
          ref={scrollContainerRef}
          className="overflow-x-auto overflow-y-visible scrollbar-hide scroll-smooth"
          style={{
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          <div className="flex items-start gap-2 px-8 pt-2 pb-8 min-w-max">
            {sortedMovies.map((movie, index) => {
              const isSeedMovie = movie.tmdbId === seedMovieId;
              const isBeforeSeed = index < seedIndex;
              const isAfterSeed = index > seedIndex;

              return (
                <div
                  key={movie.tmdbId}
                  ref={isSeedMovie ? seedMovieRef : undefined}
                  className="flex flex-col items-center px-2"
                >
                  {/* Year marker */}
                  <div
                    className={cn(
                      "text-xs mb-2 font-medium transition-colors duration-300",
                      isSeedMovie
                        ? "text-primary font-bold text-sm"
                        : "text-muted-foreground"
                    )}
                  >
                    {movie.releaseYear}
                  </div>

                  {/* Movie card wrapper - extra padding for hover scale */}
                  <div className="p-2">
                    <div
                      className={cn(
                        "relative cursor-pointer transition-all duration-300 ease-out",
                        "rounded-lg overflow-hidden shadow-md",
                        // Base size
                        isSeedMovie ? "w-36 h-52" : "w-28 h-40",
                        // Hover effects
                        "hover:scale-110 hover:z-30 hover:shadow-2xl",
                        // Ring effect
                        isSeedMovie
                          ? "ring-4 ring-primary ring-offset-2 ring-offset-background"
                          : "hover:ring-2 hover:ring-primary/50",
                        // Opacity for non-seed movies
                        isBeforeSeed && "opacity-70 hover:opacity-100",
                        isAfterSeed && "opacity-70 hover:opacity-100"
                      )}
                      onClick={() => onMovieClick?.(movie)}
                      style={{
                        transformOrigin: "center center",
                      }}
                    >
                      {/* Poster */}
                      <Image
                        src={getImageUrl(movie.posterPath, "w342")}
                        alt={movie.title}
                        fill
                        className="object-cover transition-transform duration-300"
                        sizes="(max-width: 768px) 112px, 144px"
                      />

                      {/* Seed movie badge */}
                      {isSeedMovie && (
                        <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg whitespace-nowrap">
                          Selected
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Title below card */}
                  <div
                    className={cn(
                      "text-center px-1",
                      isSeedMovie ? "max-w-40" : "max-w-32"
                    )}
                  >
                    <p
                      className={cn(
                        "text-xs line-clamp-2 transition-colors duration-300",
                        isSeedMovie
                          ? "font-semibold text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      {movie.title}
                    </p>
                  </div>

                  {/* Movie rating */}
                  <div className="mt-2 flex items-center justify-center gap-1">
                    <Star
                      className={cn(
                        "h-3 w-3",
                        isSeedMovie
                          ? "fill-yellow-500 text-yellow-500"
                          : "fill-yellow-500/70 text-yellow-500/70"
                      )}
                    />
                    <span
                      className={cn(
                        "text-xs font-medium",
                        isSeedMovie ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {movie.voteAverage ? movie.voteAverage.toFixed(1) : "N/A"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

    </div>
  );
}
