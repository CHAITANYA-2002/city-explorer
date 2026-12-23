import { Link } from "react-router-dom";
import { Compass, ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-heritage-sand px-6">
      <div className="w-full max-w-md text-center">
        <div className="w-20 h-20 rounded-[2rem] bg-primary/5 border border-primary/10 flex items-center justify-center mx-auto mb-8">
          <Compass className="w-9 h-9 text-primary" />
        </div>

        <p className="text-[10px] font-black text-primary uppercase tracking-[0.4em] mb-4">
          404 — Off the Trail
        </p>
        <h1 className="font-serif text-4xl italic text-foreground mb-4 leading-tight">
          This path doesn't exist
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed mb-10">
          The page you're looking for has wandered off. Head back to the gateway
          and start your journey again.
        </p>

        <Link
          to="/"
          className="inline-flex items-center justify-center gap-3 px-10 py-5 bg-foreground text-white rounded-[2rem] font-black text-[10px] tracking-[0.2em] uppercase shadow-luxury active:scale-95 transition-transform"
        >
          Return to the Gateway
          <ArrowRight className="w-4 h-4 text-accent" />
        </Link>
      </div>
    </div>
  );
}
