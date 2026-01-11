"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { useAction, useMutation, useQuery } from "convex/react";

import { api } from "../../../../../convex/_generated/api";
import { DiscoveryContainer } from "@/components/discovery/discovery-container";
import { Skeleton } from "@/components/ui/skeleton";
import { parseMovieSlug, getMovieUrl } from "@/lib/utils";

interface MoviePageProps {
  params: {
    slug: string;
  };
}

interface MovieData {
  tmdbId: number;
  title: string;
  posterPath: string | null;
  releaseYear: number;
  voteAverage?: number;
}

export default function MoviePage({ params }: MoviePageProps) {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const [movie, setMovie] = useState<MovieData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getMovieDetails = useAction(api.tmdb.getMovieDetails);

  // Ensure user exists in Convex
  const createUser = useMutation(api.users.createUser);
  const convexUser = useQuery(
    api.users.getUser,
    user?.id ? { clerkId: user.id } : "skip"
  );

  useEffect(() => {
    if (user && !convexUser) {
      createUser({
        clerkId: user.id,
        email: user.emailAddresses[0]?.emailAddress || "",
        name: user.fullName || undefined,
        imageUrl: user.imageUrl || undefined,
      });
    }
  }, [user, convexUser, createUser]);

  // Parse slug and fetch movie details
  useEffect(() => {
    async function fetchMovie() {
      const parsed = parseMovieSlug(params.slug);

      if (!parsed) {
        setError("Invalid movie URL");
        setIsLoading(false);
        return;
      }

      try {
        const details = await getMovieDetails({ tmdbId: parsed.tmdbId });

        if (!details) {
          setError("Movie not found");
          setIsLoading(false);
          return;
        }

        setMovie({
          tmdbId: details.tmdbId,
          title: details.title,
          posterPath: details.posterPath,
          releaseYear: details.releaseYear,
          voteAverage: details.voteAverage,
        });
      } catch (err) {
        console.error("Error fetching movie:", err);
        setError("Failed to load movie");
      } finally {
        setIsLoading(false);
      }
    }

    fetchMovie();
  }, [params.slug, getMovieDetails]);

  const handleBack = () => {
    router.push("/explore");
  };

  const handleSelectMovie = (newMovie: MovieData) => {
    // Navigate to the new movie's URL
    const url = getMovieUrl(newMovie.title, newMovie.releaseYear, newMovie.tmdbId);
    router.push(url);
  };

  if (!isLoaded || isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-start gap-4">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-48 flex-1" />
        </div>
        <Skeleton className="h-12 w-64" />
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
    );
  }

  if (error) {
    return (
      <div className="max-w-6xl mx-auto py-24 text-center">
        <h1 className="text-2xl font-bold mb-4">{error}</h1>
        <p className="text-muted-foreground mb-6">
          The movie you're looking for could not be found.
        </p>
        <button
          onClick={handleBack}
          className="text-primary hover:underline"
        >
          Go back to Explore
        </button>
      </div>
    );
  }

  if (!movie) {
    return null;
  }

  return (
    <div className="max-w-6xl mx-auto">
      <DiscoveryContainer
        selectedMovie={movie}
        onBack={handleBack}
        onSelectMovie={handleSelectMovie}
      />
    </div>
  );
}
