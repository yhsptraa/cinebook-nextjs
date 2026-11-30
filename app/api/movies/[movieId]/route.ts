import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { movies } from "@/db/schema";
import { handleError, HttpError, json } from "@/lib/api";

type Context = {
  params: Promise<{ movieId: string }>;
};

export async function GET(_request: Request, { params }: Context) {
  try {
    const { movieId: rawMovieId } = await params;
    const movieId = z.coerce.number().int().positive().parse(rawMovieId);
    const [movie] = await db
      .select({
        id: movies.id,
        title: movies.title,
        imageUrl: movies.image_url,
        format: movies.format,
        rating: movies.rating,
        duration: movies.duration,
        synopsis: movies.synopsis,
        category: movies.category,
      })
      .from(movies)
      .where(eq(movies.id, movieId))
      .limit(1);

    if (!movie) throw new HttpError(404, "Film tidak ditemukan.");
    return json({ movie });
  } catch (error) {
    return handleError(error);
  }
}
