fn main() {
  println!("cargo:rerun-if-changed=../index.html");
  println!("cargo:rerun-if-changed=../app.js");
  println!("cargo:rerun-if-changed=../style.css");
  println!("cargo:rerun-if-changed=../styles");
  tauri_build::build()
}
