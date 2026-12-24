package tn.tunisiaclaim.user;

import org.mapstruct.Mapper;
import tn.tunisiaclaim.user.dto.UserResponse;

@Mapper(componentModel = "spring")
public interface UserMapper {
    UserResponse toResponse(User user);
}
