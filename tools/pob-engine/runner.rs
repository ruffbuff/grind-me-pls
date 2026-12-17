use std::ffi::{c_char, c_void, CStr};
#[link(name = "lua51", kind = "raw-dylib")]
extern "C" {
    fn luaL_newstate() -> *mut c_void;
    fn luaL_openlibs(l: *mut c_void);
    fn luaL_loadfile(l: *mut c_void, name: *const c_char) -> i32;
    fn lua_pcall(l: *mut c_void, nargs: i32, nresults: i32, err: i32) -> i32;
    fn lua_tolstring(l: *mut c_void, index: i32, len: *mut usize) -> *const c_char;
}
fn main() {
    unsafe {
        let l = luaL_newstate();
        assert!(!l.is_null());
        luaL_openlibs(l);
        if luaL_loadfile(l, b"calculate.lua\0".as_ptr().cast()) != 0 || lua_pcall(l, 0, 0, 0) != 0 {
            let err = lua_tolstring(l, -1, std::ptr::null_mut());
            if !err.is_null() {
                eprintln!("{}", CStr::from_ptr(err).to_string_lossy())
            }
            std::process::exit(1)
        }
    }
}
