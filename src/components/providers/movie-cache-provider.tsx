"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";

interface Movie {
  tmdbId: number;
  title: string;
  posterPath: string | null;
  releaseYear: number;
  voteAverage: number;
  voteCount: number;
}

interface MovieCacheContextType {
  popularMovies: Movie[];
  topRatedMovies: Movie[];
  isPopularLoaded: boolean;
  isTopRatedLoaded: boolean;
  setPopularMovies: (movies: Movie[]) => void;
  setTopRatedMovies: (movies: Movie[]) => void;
}

const MovieCacheContext = createContext<MovieCacheContextType | null>(null);

export function MovieCacheProvider({ children }: { children: ReactNode }) {
  const [popularMovies, setPopularMoviesState] = useState<Movie[]>([]);
  const [topRatedMovies, setTopRatedMoviesState] = useState<Movie[]>([]);
  const [isPopularLoaded, setIsPopularLoaded] = useState(false);
  const [isTopRatedLoaded, setIsTopRatedLoaded] = useState(false);

  const setPopularMovies = useCallback((movies: Movie[]) => {
    setPopularMoviesState(movies);
    setIsPopularLoaded(true);
  }, []);

  const setTopRatedMovies = useCallback((movies: Movie[]) => {
    setTopRatedMoviesState(movies);
    setIsTopRatedLoaded(true);
  }, []);

  return (
    <MovieCacheContext.Provider
      value={{
        popularMovies,
        topRatedMovies,
        isPopularLoaded,
        isTopRatedLoaded,
        setPopularMovies,
        setTopRatedMovies,
      }}
    >
      {children}
    </MovieCacheContext.Provider>
  );
}

export function useMovieCache() {
  const context = useContext(MovieCacheContext);
  if (!context) {
    throw new Error("useMovieCache must be used within a MovieCacheProvider");
  }
  return context;
}
