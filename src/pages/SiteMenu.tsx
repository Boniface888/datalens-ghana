import { useRef } from "react";
import { Menu, X } from "lucide-react";
import { InfoLinks } from "./InfoPage";
import "./siteMenu.css";

export function SiteMenu({ page }: { page: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      <button
        className="menuTrigger"
        aria-label="Open navigation"
        aria-haspopup="dialog"
        aria-controls="siteDrawer"
        onClick={() => ref.current?.showModal()}
      >
        <Menu size={23} />
      </button>
      <dialog
        id="siteDrawer"
        ref={ref}
        aria-labelledby="drawerTitle"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="drawerBody">
          <div className="drawerHead">
            <h2 id="drawerTitle">
              DataLens <em>Ghana</em>
            </h2>
            <button aria-label="Close navigation" onClick={close}>
              <X size={21} />
            </button>
          </div>
          <div role="navigation" aria-label="More pages">
            <InfoLinks page={page} close={close} />
          </div>
        </div>
      </dialog>
    </>
  );
}
