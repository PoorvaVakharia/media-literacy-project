export function loadAcademicLevel(uid) {
    return localStorage.getItem(`knovels:academicLevel:${uid}`) ?? "";
}

export function saveAcademicLevel(uid, academicLevel) {
    localStorage.setItem(`knovels:academicLevel:${uid}`, academicLevel);
}
