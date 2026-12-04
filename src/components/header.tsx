import Image from "next/image";
import Link from "next/link";
import { AccountMenu } from "@/components/account-menu";
import { SavedSurveysLink } from "@/components/saved-surveys-link";
import { Button } from "@/components/ui/button";

type HeaderProps = {
  showCreateButton?: boolean;
  showLogin?: boolean;
};

export function Header({
  showCreateButton = true,
  showLogin = true,
}: HeaderProps) {
  return (
    <header className="border-border border-b">
      <div className="mx-auto flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-8 lg:px-30">
        <Link
          href="/"
          className="focus-visible:ring-ring/50 shrink-0 rounded-md outline-none focus-visible:ring-3"
        >
          <Image
            src="/title.png"
            alt="つくばばん"
            width={763}
            height={238}
            className="h-9 w-auto object-contain sm:h-10"
          />
        </Link>
        <div className="flex items-center gap-3 sm:gap-4">
          <SavedSurveysLink />
          {showCreateButton && (
            <Button
              asChild
              className="text-bold h-10 bg-purple-500 px-4 text-base text-white hover:bg-purple-600"
            >
              <Link href="/new">募集作成</Link>
            </Button>
          )}
          <AccountMenu showLogin={showLogin} />
        </div>
      </div>
    </header>
  );
}
