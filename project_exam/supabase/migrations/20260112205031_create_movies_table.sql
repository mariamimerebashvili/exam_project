/*
  # Create movies table

  ## Overview
  This migration creates the core movies table for the Movie Explorer application.

  ## New Tables
  
  ### `movies`
  - `id` (uuid, primary key) - Unique identifier for each movie
  - `title` (text) - Movie title
  - `description` (text) - Movie description/synopsis
  - `rating` (numeric) - Movie rating (0-10)
  - `category` (text) - Movie category/genre (Action, Drama, Comedy, etc.)
  - `poster_url` (text) - URL to movie poster image
  - `banner_url` (text) - URL to hero banner image
  - `year` (integer) - Release year
  - `featured` (boolean) - Whether movie is featured in hero section
  - `created_at` (timestamptz) - Timestamp of record creation

  ## Security
  - Enable RLS on `movies` table
  - Add policy for public read access (movie data is public)
*/

CREATE TABLE IF NOT EXISTS movies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  rating numeric(3,1) NOT NULL CHECK (rating >= 0 AND rating <= 10),
  category text NOT NULL,
  poster_url text NOT NULL,
  banner_url text,
  year integer NOT NULL,
  featured boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE movies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view movies"
  ON movies FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Authenticated users can view movies"
  ON movies FOR SELECT
  TO authenticated
  USING (true);