export type Person = {handle: string, nickname: string, following: boolean, follows_you: boolean}

export function relationship(person: Person) {
  if (person.following && person.follows_you) return '친구'
  if (person.following) return '팔로잉'
  if (person.follows_you) return '팔로워'
  return '팔로우 전'
}
