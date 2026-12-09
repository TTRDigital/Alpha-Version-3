import type { Img as ImgT } from "@/lib/types";
import { Carousel } from "@/components/ui/Carousel";
import { Openable, PhotoButton } from "@/components/ui/PhotoGrid";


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
          <Openable images={images}>
            <Carousel label="Project photos" dark slideClass="w-[86%] sm:w-[64%] lg:w-[56%]">
              {images.map((im, i) => (
                <figure key={`${im.src}-${i}`} className="relative aspect-[16/10] overflow-hidden rounded-[24px] bg-surface">
                  {/* Lazy: the strip is far down the page (eager photos were preloaded in the head, ahead of the banner) */}
                  <PhotoButton image={im} index={i} sizes="(min-width: 1024px) 60vw, 86vw" />
                </figure>
              ))}
            </Carousel>
          </Openable>
        </div>
      </div>
    </section>
  );
}
