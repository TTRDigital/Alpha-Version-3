import type { Img as ImgT } from "@/lib/types";
import { Img } from "@/components/ui/Img";
import { Carousel } from "@/components/ui/Carousel";


/**
 * Project photos as a wide strip you move with arrows (or a swipe on touch screens): a dark
 * band with the heading, then the photos side by side with a "01 / 08" counter. Nothing moves
 * with the page scroll; all photos are in the page.
 */
export function HorizontalGallery({ images, head }: { images: ImgT[]; head: React.ReactNode }) {
  return (
    <section className="theme-dark relative overflow-hidden bg-coal">
      <div className="container-x py-24 sm:py-28">
        <div className="max-w-3xl">{head}</div>
        <div className="mt-12">
          <Carousel label="Project photos" dark slideClass="w-[86%] sm:w-[64%] lg:w-[56%]">
            {images.map((im, i) => (
              <figure key={`${im.src}-${i}`} className="group relative aspect-[16/10] overflow-hidden rounded-[24px] bg-surface">
                <Img image={im} fill loading={i < 2 ? "eager" : "lazy"} fetchPriority="low" sizes="(min-width: 1024px) 60vw, 86vw" className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]" />
              </figure>
            ))}
          </Carousel>
        </div>
      </div>
    </section>
  );
}
