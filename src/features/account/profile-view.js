"use client";

import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { FormField } from "@/components/common/form-field";
import { useAuth } from "@/hooks/use-auth";
import { isValidPhone } from "@/lib/validators";
import { AVATAR_MAX_BYTES, AVATAR_TYPES, useProfileStore } from "@/store/profile-store";

const initialsOf = (name) => String(name).split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

/** Profile card: view and edit name, phone and a profile photo. The email comes from the sign-in record and is read-only. */
export function ProfileView() {
  const { user } = useAuth();
  const saveProfile = useProfileStore((s) => s.saveProfile);
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState({ name: "", phone: "" });
  const [errors, setErrors] = useState({});
  const [photoError, setPhotoError] = useState("");
  const [notice, setNotice] = useState("");
  const fileRef = useRef(null);
  if (!user) return null; // the route guard normally prevents this

  const start = () => {
    setValues({ name: user.name, phone: user.phone ?? "" });
    setErrors({});
    setNotice("");
    setEditing(true);
  };

  function submit(e) {
    e.preventDefault();
    const errs = {};
    if (values.name.trim().length < 2) errs.name = "Enter your full name.";
    if (!isValidPhone(values.phone)) errs.phone = "Enter a valid 10-digit mobile number.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    saveProfile(user.id, { name: values.name.trim(), phone: values.phone.replace(/[\s-]/g, "") });
    setEditing(false);
    setNotice("Profile saved in this browser.");
  }

  function onPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow choosing the same file again
    if (!file) return;
    setPhotoError("");
    if (!AVATAR_TYPES.includes(file.type)) return setPhotoError("Choose a PNG, JPEG or WebP image.");
    if (file.size > AVATAR_MAX_BYTES) return setPhotoError(`Choose an image under ${Math.round(AVATAR_MAX_BYTES / 1024)} KB.`);
    const reader = new FileReader();
    reader.onload = () => {
      saveProfile(user.id, { avatar: String(reader.result) });
      setNotice("Profile photo updated.");
    };
    reader.onerror = () => setPhotoError("We couldn't read that image. Try another one.");
    reader.readAsDataURL(file);
  }

  return (
    <section aria-labelledby="profile-heading" className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
      <h2 id="profile-heading" className="sr-only">
        Profile
      </h2>
      <div className="flex flex-wrap items-center gap-4">
        {user.avatar ? (
          // A plain <img> on purpose: the photo is a small data URL kept in this browser, not a remote image to optimise.
          <img src={user.avatar} alt="Your profile photo" className="h-20 w-20 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true" className="grid h-20 w-20 place-items-center rounded-full bg-brand-50 text-xl font-semibold text-brand-700">
            {initialsOf(user.name)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold">{user.name}</p>
          <p className="truncate text-sm text-ink-soft">{user.email}</p>
          <p className="text-xs capitalize text-ink-soft">{user.role} account</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <input ref={fileRef} id="profile-photo" type="file" accept={AVATAR_TYPES.join(",")} onChange={onPhoto} className="sr-only" aria-label="Upload profile photo" />
        <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 font-medium hover:bg-surface-muted">
          <Camera className="h-4 w-4" aria-hidden="true" /> {user.avatar ? "Change photo" : "Add photo"}
        </button>
        {user.avatar && (
          <button type="button" onClick={() => { saveProfile(user.id, { avatar: null }); setNotice("Profile photo removed."); }} className="text-danger hover:underline">
            Remove photo
          </button>
        )}
        {!editing && (
          <button type="button" onClick={start} className="rounded-md bg-brand-600 px-4 py-1.5 font-medium text-white hover:bg-brand-700">
            Edit profile
          </button>
        )}
      </div>
      {photoError && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {photoError}
        </p>
      )}
      <p role="status" className="mt-2 min-h-5 text-xs text-success">
        {notice}
      </p>

      {editing && (
        <form onSubmit={submit} noValidate className="mt-4 max-w-md space-y-4">
          <FormField label="Full name" name="name" autoComplete="name" value={values.name} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} error={errors.name} />
          <FormField label="Email" name="email" type="email" value={user.email} readOnly hint="Your email is part of your sign-in and can't be changed here." />
          <FormField label="Mobile number" name="phone" type="tel" inputMode="numeric" autoComplete="tel" value={values.phone} onChange={(e) => setValues((v) => ({ ...v, phone: e.target.value }))} error={errors.phone} />
          <div className="flex gap-3">
            <button type="submit" className="rounded-md bg-brand-600 px-5 py-2 text-sm font-medium text-white hover:bg-brand-700">
              Save profile
            </button>
            <button type="button" onClick={() => setEditing(false)} className="rounded-md border border-line px-5 py-2 text-sm font-medium hover:bg-surface-muted">
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
