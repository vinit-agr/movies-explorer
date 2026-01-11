"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { useAction, useMutation, useQuery } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { ArrowLeft, Star } from "lucide-react";

import { api } from "../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { getImageUrl, getMovieUrl } from "@/lib/utils";
import { trackEvent } from "@/components/providers/posthog-provider";

import { DiscoveryToggle, DiscoveryMode } from "./discovery-toggle";
import { DirectorInfo } from "./director-info";
import { StudioInfo } from "./studio-info";
import { FilmographyTimeline } from "./filmography-timeline";
import { MovieCard } from "@/components/movie/movie-card";
import { MovieGrid } from "@/components/movie/movie-grid";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarDays, Award } from "lucide-react";

interface SelectedMovie {
  tmdbId: number;
  title: string;
  posterPath: string | null;
  releaseYear: number;
  voteAverage?: number;
}

interface DisplayedMovie extends SelectedMovie {
  overview?: string;
  runtime?: number;
  directorName?: string;
}

interface DiscoveryContainerProps {
  selectedMovie: SelectedMovie;
  onBack: () => void;
  onSelectMovie?: (movie: SelectedMovie) => void;
}

export function DiscoveryContainer({
  selectedMovie,
  onBack,
  onSelectMovie,
}: DiscoveryContainerProps) {
  const { user } = useUser();
  const { toast } = useToast();
  const [mode, setMode] = useState<DiscoveryMode>("director");
  const [directorData, setDirectorData] = useState<any>(null);
  const [studioData, setStudioData] = useState<any>(null);
  const [isLoadingDirector, setIsLoadingDirector] = useState(false);
  const [isLoadingStudio, setIsLoadingStudio] = useState(false);

  // Track the displayed movie separately from the discovery source
  const [displayedMovie, setDisplayedMovie] = useState<DisplayedMovie>(selectedMovie);

  // Track the director/studio IDs to know if we're navigating within the same filmography
  const currentDirectorId = useRef<number | null>(null);
  const currentStudioId = useRef<number | null>(null);

  const discoverByDirector = useAction(api.tmdb.discoverByDirector);
  const discoverByStudio = useAction(api.tmdb.discoverByStudio);
  const getMovieDetails = useAction(api.tmdb.getMovieDetails);

  // Get user from Convex
  const convexUser = useQuery(
    api.users.getUser,
    user?.id ? { clerkId: user.id } : "skip"
  );

  // Query favorites and watchlist
  const favorites = useQuery(
    api.favorites.getFavorites,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );
  const watchlist = useQuery(
    api.watchlist.getWatchlist,
    convexUser?._id ? { userId: convexUser._id } : "skip"
  );

  // Create sets for quick lookup
  const favoriteIds = new Set(favorites?.map((f) => f.tmdbId) || []);
  const watchlistIds = new Set(watchlist?.map((w) => w.tmdbId) || []);

  // Mutations
  const toggleFavorite = useMutation(api.favorites.toggleFavorite);
  const toggleWatchlist = useMutation(api.watchlist.toggleWatchlist);

  // Fetch director data - only when director changes
  useEffect(() => {
    async function fetchDirector() {
      setIsLoadingDirector(true);
      try {
        const data = await discoverByDirector({
          tmdbId: selectedMovie.tmdbId,
          userId: convexUser?._id,
        });
        setDirectorData(data);
        currentDirectorId.current = data?.director?.id || null;

        // Update displayed movie with full details from seedMovie
        if (data?.seedMovie) {
          setDisplayedMovie({
            tmdbId: selectedMovie.tmdbId,
            title: data.seedMovie.title || selectedMovie.title,
            posterPath: data.seedMovie.posterPath || selectedMovie.posterPath,
            releaseYear: data.seedMovie.releaseYear || selectedMovie.releaseYear,
            voteAverage: data.seedMovie.voteAverage || selectedMovie.voteAverage,
            overview: data.seedMovie.overview,
            runtime: data.seedMovie.runtime,
            directorName: data.seedMovie.directorName,
          });
        }

        trackEvent.discoveryStarted(selectedMovie.tmdbId, selectedMovie.title, "director");
      } catch (error) {
        console.error("Error fetching director data:", error);
        toast({
          title: "Error",
          description: "Failed to load director information",
          variant: "destructive",
        });
      } finally {
        setIsLoadingDirector(false);
      }
    }
    fetchDirector();
  }, [selectedMovie.tmdbId, discoverByDirector, toast, selectedMovie.title, convexUser?._id]);

  // Fetch studio data only when switching to studio mode
  useEffect(() => {
    if (mode === "studio" && !studioData && !isLoadingStudio) {
      const fetchStudio = async () => {
        setIsLoadingStudio(true);
        try {
          const data = await discoverByStudio({
            tmdbId: selectedMovie.tmdbId,
            userId: convexUser?._id,
          });
          setStudioData(data);
          currentStudioId.current = data?.studio?.id || null;
          trackEvent.discoveryStarted(selectedMovie.tmdbId, selectedMovie.title, "studio");
        } catch (error) {
          console.error("Error fetching studio data:", error);
          toast({
            title: "Error",
            description: "Failed to load studio information",
            variant: "destructive",
          });
        } finally {
          setIsLoadingStudio(false);
        }
      };
      fetchStudio();
    }
  }, [mode, studioData, isLoadingStudio, selectedMovie.tmdbId, discoverByStudio, toast, selectedMovie.title, convexUser?._id]);

  const handleModeChange = (newMode: DiscoveryMode) => {
    setMode(newMode);
    trackEvent.discoveryModeToggled(newMode);
  };

  const handleToggleFavorite = async (movie: any) => {
    if (!convexUser) return;
    try {
      const result = await toggleFavorite({
        userId: convexUser._id,
        tmdbId: movie.tmdbId,
        title: movie.title,
        posterPath: movie.posterPath,
        releaseYear: movie.releaseYear,
      });
      if (result.added) {
        trackEvent.movieAddedToFavorites(movie.tmdbId, movie.title);
        toast({ title: "Added to favorites" });
      } else {
        toast({ title: "Removed from favorites" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to update favorites", variant: "destructive" });
    }
  };

  const handleToggleWatchlist = async (movie: any) => {
    if (!convexUser) return;
    try {
      const result = await toggleWatchlist({
        userId: convexUser._id,
        tmdbId: movie.tmdbId,
        title: movie.title,
        posterPath: movie.posterPath,
        releaseYear: movie.releaseYear,
      });
      if (result.added) {
        trackEvent.movieAddedToWatchlist(movie.tmdbId, movie.title);
        toast({ title: "Added to watchlist" });
      } else {
        toast({ title: "Removed from watchlist" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to update watchlist", variant: "destructive" });
    }
  };

  // Handle timeline movie click - optimized to avoid refetching when staying in same filmography
  const handleTimelineMovieClick = useCallback(async (movie: {
    tmdbId: number;
    title: string;
    posterPath: string | null;
    releaseYear: number;
    voteAverage?: number;
  }) => {
    if (movie.tmdbId === displayedMovie.tmdbId) return;

    // Update the URL using history API directly to avoid React re-render
    // This updates the browser URL without triggering Next.js navigation
    const newUrl = getMovieUrl(movie.title, movie.releaseYear, movie.tmdbId);
    window.history.replaceState(window.history.state, '', newUrl);

    // Update the displayed movie immediately with basic info
    setDisplayedMovie({
      tmdbId: movie.tmdbId,
      title: movie.title,
      posterPath: movie.posterPath,
      releaseYear: movie.releaseYear,
      voteAverage: movie.voteAverage,
      // Keep director name since we're in the same filmography
      directorName: displayedMovie.directorName,
    });

    // Fetch additional movie details (overview, runtime) in the background
    try {
      const details = await getMovieDetails({ tmdbId: movie.tmdbId });
      if (details) {
        setDisplayedMovie(prev => ({
          ...prev,
          overview: details.overview,
          runtime: details.runtime,
          directorName: details.directorName || prev.directorName,
        }));
      }
    } catch (error) {
      console.error("Error fetching movie details:", error);
    }
  }, [displayedMovie.tmdbId, displayedMovie.directorName, getMovieDetails]);

  const currentData = mode === "director" ? directorData : studioData;
  const isLoading = mode === "director" ? isLoadingDirector : isLoadingStudio;

  // Build the movies list for the timeline
  const timelineMovies = currentData ? [
    // Include all movies from recommendations
    ...(currentData.recommendations?.map((rec: any) => ({
      tmdbId: rec.movie.tmdbId,
      title: rec.movie.title,
      posterPath: rec.movie.posterPath,
      releaseYear: rec.movie.releaseYear,
      voteAverage: rec.movie.voteAverage,
    })) || []),
    // Include the original seed movie if not already in recommendations
    {
      tmdbId: selectedMovie.tmdbId,
      title: selectedMovie.title,
      posterPath: selectedMovie.posterPath,
      releaseYear: selectedMovie.releaseYear,
      voteAverage: selectedMovie.voteAverage,
    },
  ].filter((movie, index, self) =>
    index === self.findIndex((m) => m.tmdbId === movie.tmdbId)
  ) : [];

  const timelineTitle = mode === "director"
    ? `Films by ${directorData?.director?.name || "Director"}`
    : `Films from ${studioData?.studio?.name || "Studio"}`;

  return (
    <div className="space-y-6">
      {/* Back button and seed movie */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" onClick={onBack} className="mt-2">
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <Card className="flex-1">
          <CardContent className="p-5">
            <div className="flex gap-5">
              {/* Movie Poster - Larger */}
              <div className="relative h-48 w-32 flex-shrink-0 overflow-hidden rounded-lg shadow-lg">
                <Image
                  src={getImageUrl(displayedMovie.posterPath, "w342")}
                  alt={displayedMovie.title}
                  fill
                  className="object-cover"
                  sizes="128px"
                />
              </div>

              {/* Movie Info */}
              <div className="flex-1 min-w-0">
                <h2 className="text-2xl font-bold mb-2">{displayedMovie.title}</h2>

                <div className="flex items-center gap-3 text-sm text-muted-foreground mb-3">
                  <span className="font-medium">{displayedMovie.releaseYear}</span>
                  {displayedMovie.voteAverage && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />
                        <span className="font-medium">{displayedMovie.voteAverage.toFixed(1)}</span>
                      </span>
                    </>
                  )}
                  {displayedMovie.runtime && (
                    <>
                      <span>•</span>
                      <span>{displayedMovie.runtime} min</span>
                    </>
                  )}
                </div>

                {displayedMovie.directorName && (
                  <p className="text-sm text-muted-foreground mb-3">
                    Directed by <span className="text-foreground font-medium">{displayedMovie.directorName}</span>
                  </p>
                )}

                {/* Movie Overview/Description */}
                {displayedMovie.overview && (
                  <p className="text-sm text-muted-foreground line-clamp-4 leading-relaxed">
                    {displayedMovie.overview}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Discovery Toggle */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Discover Similar Movies</h3>
        <DiscoveryToggle
          mode={mode}
          onModeChange={handleModeChange}
          directorName={directorData?.director?.name}
          studioName={studioData?.studio?.name}
        />
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-60 w-full rounded-lg" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Director/Studio Info */}
      {!isLoading && currentData && (
        <>
          {mode === "director" && directorData?.director && (
            <DirectorInfo {...directorData.director} />
          )}
          {mode === "studio" && studioData?.studio && (
            <StudioInfo {...studioData.studio} />
          )}

          {/* View Tabs: Filmography Timeline & Recommendations */}
          <Tabs defaultValue="filmography" className="w-full">
            <TabsList className="mb-4">
              <TabsTrigger value="filmography" className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4" />
                Filmography Timeline
              </TabsTrigger>
              <TabsTrigger value="recommendations" className="flex items-center gap-2">
                <Award className="h-4 w-4" />
                Recommendations
              </TabsTrigger>
            </TabsList>

            <TabsContent value="filmography">
              <FilmographyTimeline
                movies={timelineMovies}
                seedMovieId={displayedMovie.tmdbId}
                title={timelineTitle}
                onMovieClick={handleTimelineMovieClick}
              />
            </TabsContent>

            <TabsContent value="recommendations">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">
                    Recommended Films
                    <span className="text-sm font-normal text-muted-foreground ml-2">
                      (sorted by relevance)
                    </span>
                  </h3>
                  <Badge variant="secondary">
                    {currentData.recommendations?.length || 0} movies
                  </Badge>
                </div>

                {currentData.recommendations?.length > 0 ? (
                  <MovieGrid>
                    {currentData.recommendations.map((rec: any) => (
                      <MovieCard
                        key={rec.movie.tmdbId}
                        tmdbId={rec.movie.tmdbId}
                        title={rec.movie.title}
                        posterPath={rec.movie.posterPath}
                        releaseYear={rec.movie.releaseYear}
                        voteAverage={rec.movie.voteAverage}
                        score={rec.score}
                        scoreBreakdown={rec.scoreBreakdown}
                        showScore={true}
                        isFavorite={favoriteIds.has(rec.movie.tmdbId)}
                        isInWatchlist={watchlistIds.has(rec.movie.tmdbId)}
                        onToggleFavorite={() => handleToggleFavorite(rec.movie)}
                        onToggleWatchlist={() => handleToggleWatchlist(rec.movie)}
                      />
                    ))}
                  </MovieGrid>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    No recommendations found
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
